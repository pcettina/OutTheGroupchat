# Two-Week Build Plan — OutTheGroupchat

**Created:** 2026-06-29 · **Refreshed:** 2026-07-27 (Arc 2 authored)
**Horizon:** Arc 1 — 14 nightly builds, `nightly/2026-06-30` → `nightly/2026-07-13` (✅ all complete) · Arc 2 — 14 nightly builds, `nightly/2026-07-28` → `nightly/2026-08-10`
**Owner of execution:** the `nightly-otgc-build` scheduled agent (reads this file in Phase 0, executes one Day per run).
**Next Day to execute:** **Day 16** (first non-✅ entry).
**Status legend:** ⬜ PENDING · 🟡 IN PROGRESS · ✅ COMPLETE (`<PR link>`, `<date>`) · ⏭️ SKIPPED (reason)

---

## 0. How the nightly agent consumes this plan (READ FIRST)

The nightly build is **plan-driven** for the next two weeks. Each night, in Phase 0, the coordinator:

1. Reads this file's **Day table** (§2 Arc 1, then §2b Arc 2) top-to-bottom.
2. Selects the **first Day whose Status is not ✅ COMPLETE** → that becomes tonight's `PLANNED_BUILD`. The `Target branch` date is a **label/guide, not a hard gate** — if a night was missed, the queue simply advances to the next unstarted Day (catch-up). If the build is running ahead, it still only takes the next unstarted Day.
3. Phase 4 generates its task list **from that Day's Tasks** (they already specify files + acceptance) instead of the generic refactor-phase heuristic.
4. Phase 5 executes them in the usual 3 waves (tests → features → shared files).
5. Phase 6 validates (build/lint/test/prisma — all must stay green).
6. Wave 3 marks **this Day ✅ COMPLETE** in §2 with the PR link + date, and appends any carry-over to the Day's "Carry-over" line.

**Guard rails (unchanged, still authoritative):**
- The **escalation guard wins.** If `main` is ≥5 nightlies behind the clean linear tip (Phase 1 check), the night stays **doc-only / no feature fan-out** regardless of this plan — do NOT execute a Day's feature tasks while the backlog is stalled. Resume plan execution the night after `main` is fast-forwarded.
- All standing **conventions** apply to every task: Zod on inputs, `getServerSession()` on protected routes, no `any`, no `console.*` (use pino), files <600 lines, Sentry `captureException` on new routes, Neon migrations additive/idempotent, no two agents touch the same file, **Wave 3 owns all shared files**, and **never reintroduce AI or revive trip-planning** code.
- **Reserved (Wave-3-only) files** now include this one: `docs/BUILD_PLAN.md`. Feature/test agents must not edit it.
- If a Day is **larger than one night**, complete what's safely green, mark it 🟡 IN PROGRESS with a "Carry-over" note, and finish it the next run *before* advancing to the next Day.
- When **all Days across §2 + §2b are ✅**, revert to `POST_PIVOT_STEADY_STATE` generic task generation (the prior behavior) and flag in recommendations that the plan is exhausted and needs a refresh. (Arc 1 hit this state on 2026-07-25; Arc 2 was authored 2026-07-27 in response — **the first non-✅ Day is now Day 15**.)

**Sizing within a Day:** each Day is one coherent epic = ~2–4 build tasks + their tests. This is intentionally leaner than the legacy 12-task night — depth on one theme beats breadth. Test tasks (Wave 1) and feature tasks (Wave 2) for the same Day ship together.

---

## 1. Why this plan (grounding)

V1's full intent-to-group loop is **already built** (intents + classifier, auto-SubCrew formation, "I'm in" join, coordination + commit, 3-axis per-event privacy picker, Interest/Presence heatmap with Crew + FoF tiers, recommendations, 3 notification types + crons). Verified live on `main` (`6bbf4dd`). So this plan does **not** rebuild V1 — it closes the **depth gaps** where a backend capability has no UI, a happy path stops one step short, or a vision-locked feature is stubbed, then layers engagement/growth/safety on top.

**The launch-blocking code gaps (verified directly 2026-06-29) drive Week 1:**
- `src/lib/hotness/score.ts` is a literal `return 1.0` stub → the OTG "currently hot" venue signal (the differentiator vs. a plain Maps search) does nothing.
- `CrewRelationshipSetting` is **read** by `lib/heatmap/aggregate.ts` but **never written** — no route/UI to set per-relationship privacy defaults (R4/R20 allow/block-lists unreachable).
- SubCrew never graduates into a Meetup (`meetupId` is read-only; no `meetup.create`).
- Onboarding is a single unmounted `InterestSelector.tsx` with stale trip-era framing → cold-start users land on empty surfaces.
- No Trust & Safety (block / remove-from-Crew / report) — critical for a social + **location** product.

**Week 2** turns the now-complete loop into something sticky: notification deep-links, search/topic discovery, growth (FoF suggestions, ping nearby), meetup depth, profile/auth depth, heatmap polish, and PWA/launch hardening.

## 1a. Parallel HUMAN ops track (NOT agent-buildable — do these alongside the plan)

These are launch-blocking but **cannot be done by the nightly agent** (Vercel/DNS/vendor-account config). They gate the *value* of several Days, so the founder should land them alongside Arc 2. Ordered by current severity (refreshed 2026-07-27):

- **🔴 HIGH — `UPSTASH_REDIS_REST_URL` + `UPSTASH_REDIS_REST_TOKEN` in Vercel prod.** `checkRateLimit` (`src/lib/rate-limit.ts`) **fails OPEN** when these are unset: with no Redis backend it returns success instead of throttling. Every rate limit in the app is therefore a **silent no-op in production today** — the login backoff, the beta password-init limiter, the report / meetup-create / crew-request quotas, and every limiter Arc 2 adds (chat send, push subscribe, data export). Setting these two vars is the single highest-value ops action outstanding; until then the app has effectively no abuse throttling.
- **`BLOB_READ_WRITE_TOKEN`** — avatar upload (`src/lib/storage.ts`) takes its graceful 503 "configure storage" path in prod without it, so no user can set a profile photo.
- **`SENTRY_DSN` + `NEXT_PUBLIC_SENTRY_DSN`** (+ source maps) — every API route calls `captureException`, but nothing is delivered anywhere without a DSN. Error monitoring is a blind spot.
- **Pusher — the 6 env vars** (`PUSHER_APP_ID`, `PUSHER_KEY`, `PUSHER_SECRET`, `PUSHER_CLUSTER` + the two `NEXT_PUBLIC_PUSHER_*` client vars). `getPusherServer()` / `getPusherClient()` return `null` without them, so all real-time is off. **Arc 2 group chat (Days 15–17) is deliberately designed to degrade to client polling**, so chat *works* without Pusher — it just feels laggy. Also gates R23 heatmap push.
- **Resend domain verification** (DKIM/SPF/DMARC) — prod email currently bounces. This is precisely why web push (Days 18–19) is the higher-leverage re-entry channel and is scheduled ahead of anything email-shaped.
- **`ADMIN_USER_IDS`** (comma-separated user ids) — the moderation console (Days 21–22) renders for **nobody** until at least one id is listed, and `GET /api/reports` already 403s everyone. Set this before or with Day 21 or Trust & Safety stays write-only.
- **Uptime monitor** (BetterStack/Checkly on `/api/health`) + status page + alert channel.
- **`GOOGLE_PLACES_API_KEY`** in prod (gates venue search / recommendations in unseeded metros).
- **`NEXTAUTH_SECRET`** strength audit/rotation.
- **NOT human-ops (deliberately):** **VAPID keys are self-generated** (`npx web-push generate-vapid-keys`), so web push is agent-buildable and Days 18–19 own it. The only founder step is copying the generated `VAPID_PUBLIC_KEY` / `VAPID_PRIVATE_KEY` / `VAPID_SUBJECT` into Vercel prod after Day 18 lands.

---

## 2. Arc 1 schedule — Days 1–14 (all ✅ COMPLETE)

> Each Day below is the authoritative task spec. Sizes: **L** multi-file feature, **M** single route/component, **S** tweak. "Create/Modify" are starting points — agents may add adjacent files following conventions, but must respect file ownership within a wave.

### Day 1 — `nightly/2026-06-30` — **Hotness signal goes live** — Status: ✅ COMPLETE (https://github.com/pcettina/OutTheGroupchat/pull/134, 2026-06-29)
**Epic:** Replace the `1.0` hotness stub with a real density-derived "currently hot" boost so recommendations stop being pure Google-Places order.
**Goal:** A venue in a rising-density cell ranks above a higher-Places-rated cold venue; `weightByCrew` actually changes ranking.
**Depends on:** nothing (HeatmapContribution rows are already written on commit + check-in).
**Tasks:**
- **[L1] Implement `computeHotnessBoost`** — *modify* `src/lib/hotness/score.ts` (the file with the literal `return 1.0` stub — implement HERE; ignore the stale "compute.ts (not yet built)" note in `config.ts`). Read `HeatmapContribution` rows (both INTERESTED/PRESENCE per config) within `HOTNESS_CONFIG.rollingWindowHours`. Note: `HeatmapContribution` carries `cellLat`/`cellLng`/`cellPrecision` (no `venueId`), so **reuse the cell-quantization in `src/lib/heatmap/contribution-writer.ts`** to map a venue's lat/lng → cell key, then count density in that cell. Apply linear decay (`decayCoefficient`); optional Crew-weight (`crewWeightFactor`) when `weightByCrew`; return a multiplier in ~[1.0, 2.5]. Pure function, injectable clock for testability. *Acceptance:* given seeded contributions, returns >1.0 for hot cells, 1.0 for empty cells, monotonic in density.
- **[M1] Wire hotness into ranking** — *modify* `src/app/api/recommendations/route.ts`. Pass real contribution data + viewer Crew into `computeHotnessBoost`; activate the `weightByCrew` param; cache per `(topicId, cityArea)` for 5 min. *Acceptance:* response `hotnessBoost` is no longer constant; ordering reflects boost.
- **[T1] Tests (Wave 1)** — *create* `src/__tests__/lib/hotness-score.test.ts` (decay, window cutoff, crew-weight, empty-cell neutral) + extend recommendations route test for boost-driven reorder.
**Carry-over:** —

### Day 2 — `nightly/2026-07-01` — **Make "hot" visible + persist the chosen venue** — Status: ✅ COMPLETE (https://github.com/pcettina/OutTheGroupchat/pull/135, 2026-06-30)
**Epic:** Surface the now-real hotness in the UI and stop losing the SubCrew's chosen venue.
**Goal:** Users see "🔥 Hot now" badges + contributor counts; a frozen SubCrew remembers its venue.
**Depends on:** Day 1 (hotness signal).
**Tasks:**
- **[M1] Hot-now badges** — *modify* `src/components/subcrews/RecommendationsList.tsx` + `src/components/heatmap/HeatmapMap.tsx`. Render a rising-density badge + contributor-count chip from `hotnessBoost`/marker density. *Acceptance:* badge shows only above a threshold; hidden when neutral.
- **[M2] Surface SubCrew venue (UI only — API already persists it)** — the PATCH on `src/app/api/subcrews/[id]/route.ts` **already writes `venueId`** (verified: Zod `venueId` + `updateData.venueId` write). Do NOT re-implement the API. Build only the missing UI: *modify* `src/components/subcrews/SubCrewCoordinationPanel.tsx` to add a venue-select (from recommendations) + display the chosen venue (the panel has zero venue references today). *Acceptance:* selecting a venue calls the existing PATCH; panel reflects it on reload.
- **[T1] Tests (Wave 1)** — *create* `src/__tests__/api/subcrews-venue.test.ts` (venue persistence, seed-only authz) + a badge render test.
**Carry-over:** —

### Day 3 — `nightly/2026-07-02` — **SubCrew graduates into a Meetup** — Status: ✅ COMPLETE (https://github.com/pcettina/OutTheGroupchat/pull/143, 2026-07-11)
**Epic:** Close the funnel: a coordinated SubCrew (time + venue frozen) becomes a durable Meetup with attendees.
**Goal:** Freezing a SubCrew creates a linked Meetup; members appear as attendees; the panel links to it.
**Depends on:** Day 2 (venue persisted).
**Tasks:**
- **[L1] Graduate-to-Meetup** — *modify* `src/app/api/subcrews/[id]/route.ts` (or commit route): on time+venue freeze, `meetup.create` from SubCrew data, attach `SubCrewMember`s as `MeetupAttendee`s, set `SubCrew.meetupId` (idempotent — never double-create). Reuse the Lane B Meetup surface. *Acceptance:* one Meetup per SubCrew; re-freeze is a no-op; attendees match members.
- **[M1] "View Meetup" state** — *modify* `src/components/subcrews/SubCrewCoordinationPanel.tsx` to show the graduated state + deep link to `/meetups/[id]`.
- **[T1] Tests (Wave 1)** — *create* `src/__tests__/api/subcrew-graduation.test.ts` (creation, idempotency, attendee linkage, authz).
**Carry-over:** —

### Day 4 — `nightly/2026-07-03` — **Per-relationship privacy defaults (the load-bearing gap)** — Status: ✅ COMPLETE (https://github.com/pcettina/OutTheGroupchat/pull/144, 2026-07-13)
**Epic:** Make R4/R20 reachable: let a user set, once per Crew member, who sees their location and at what granularity/identity.
**Goal:** A user can open "Manage who sees my location," set BLOCK/DYNAMIC_CELL/HIDDEN + KNOWN/ANONYMOUS/CREW_ANCHORED per Crew member, and the aggregator honors it.
**Depends on:** nothing new (`CrewRelationshipSetting` schema + aggregate-read already exist).
**Tasks:**
- **[L1] Write route** — *create* `src/app/api/users/relationship-settings/route.ts` (GET list + PATCH upsert per `targetId`), Zod + auth + Sentry. *Acceptance:* upsert persists; GET returns viewer's settings; aggregate reads them unchanged.
- **[M1] Management UI** — *create* `src/components/privacy/RelationshipSettingsList.tsx` + mount under `src/app/settings/privacy/` (tab/section). Per-Crew-member granularity + identity toggles; N<3 anonymous tooltip (R14). *Acceptance:* renders Crew list, persists changes, reflects defaults (Crew→KNOWN).
- **[T1] Tests (Wave 1)** — *create* `src/__tests__/api/relationship-settings.test.ts` (upsert, defaults, authz, Zod enum validation).
**Carry-over:** —

### Day 5 — `nightly/2026-07-04` — **Trust & Safety I: block a user** — Status: ✅ COMPLETE (https://github.com/pcettina/OutTheGroupchat/pull/145, 2026-07-16)
**Epic:** Baseline safety for a social+location product: block a user, enforced across every surface that could leak presence.
**Goal:** Blocking a user hides them from your Crew/feed/heatmap/check-in surfaces (and vice-versa).
**Depends on:** nothing (additive migration). NOTE: **remove-from-Crew already exists** — `DELETE /api/crew/[id]` severs the edge today; do NOT rebuild it. This Day adds *blocking* on top.
**Scope note:** block *enforcement* spans four independent query files — this is the bulk of the work and **may legitimately carry over per §0**; each surface ships with its own test. Mark 🟡 IN PROGRESS if not all four land green, and finish before Day 6.
**Tasks:**
- **[L1] UserBlock model + routes** — *modify* `prisma/schema.prisma` (additive `UserBlock` model + back-relations; idempotent migration) + *create* `src/app/api/users/[userId]/block/route.ts` (POST block / DELETE unblock). Auto-sever the Crew edge on block (reuse existing crew-delete logic). *Acceptance:* block/unblock persists; blocking an active Crew member also removes the edge.
- **[M1] Cross-surface block enforcement (carry-over-eligible)** — add block filtering to the **four** surfaces, each a separate change + test: (1) crew list `src/app/api/crew/route.ts`, (2) feed `src/app/api/feed/route.ts`, (3) heatmap aggregation `src/lib/heatmap/aggregate.ts`, (4) check-in feed `src/app/api/checkins/feed/route.ts`. *Acceptance:* a blocked pair sees nothing of each other on **all four** (no partial-leak — that is a safety regression).
- **[M2] Block UI** — *modify* `src/app/profile/[userId]/page.tsx` (+ crew list) to add block/unblock controls with confirm.
- **[T1] Tests (Wave 1)** — *create* `src/__tests__/api/user-block.test.ts` + `src/__tests__/api/block-enforcement.test.ts` (one assertion per surface). **Wave 3** adds `userBlock` mocks to `setup.ts`.
**Carry-over:** —

### Day 6 — `nightly/2026-07-05` — **Trust & Safety II: report + anti-spam** — Status: ✅ COMPLETE (https://github.com/pcettina/OutTheGroupchat/pull/146, 2026-07-17)
**Epic:** Reporting flow + abuse throttles.
**Goal:** Users can report a user/meetup; meetup creation and Crew requests are rate-limited per user.
**Depends on:** Day 5 (T&S foundation).
**Tasks:**
- **[L1] Report model + routes + UI** — *modify* `prisma/schema.prisma` (additive `Report` model) + *create* `src/app/api/reports/route.ts` (POST; admin GET list) + report buttons on profile + meetup detail. Zod + auth + Sentry. *Acceptance:* report persists with reason enum; duplicate-report idempotent.
- **[M1] Anti-spam quotas (tighten existing limiter — do NOT add a second one)** — both routes already call `checkRateLimit(apiRateLimiter, …)` via `src/lib/rate-limit.ts` (`meetup-create:<userId>`, `crew-request:<userId>`). *Modify* `src/app/api/meetups/route.ts` + `src/app/api/crew/request/route.ts` to add a **stricter creation-specific daily quota** on the existing key + a high-frequency-creator flag. *Acceptance:* over-quota returns 429; under-quota unaffected; no duplicate limiter on the same key.
- **[T1] Tests (Wave 1)** — *create* `src/__tests__/api/reports.test.ts` + extend meetup/crew-request tests for 429. **Wave 3** adds `report` mock to `setup.ts`.
**Carry-over:** —

### Day 7 — `nightly/2026-07-06` — **Activation: real onboarding + empty/error states** — Status: ✅ COMPLETE (https://github.com/pcettina/OutTheGroupchat/pull/147, 2026-07-19)
**Epic:** Get a brand-new user from signup to their first Intent without hitting blank surfaces.
**Goal:** First-run flow (add Crew → post first Intent) on a real route; every core surface has an empty state + visible error banner.
**Depends on:** nothing.
**Tasks:**
- **[L1] Onboarding flow** — *create* `src/app/onboarding/page.tsx` + onboarding step components (reuse/rewrite `src/components/onboarding/InterestSelector.tsx`, drop trip-era copy). Steps: pick Topics of interest → find/add Crew → "what are you up for?" first Intent. Mount post-signup redirect. *Acceptance:* a new user is routed through it once; completes to `/intents`.
- **[M1] Empty + error states** — *modify* `src/app/intents/page.tsx`, `src/app/subcrews/[id]/page.tsx`, `src/app/feed/page.tsx`: first-run empty states with CTAs ("You haven't signaled anything yet — what are you up for?") and replace silent catches with visible error banners. *Acceptance:* no blank/silent-fail surfaces remain on these pages.
- **[T1] Tests (Wave 1)** — *create* `src/__tests__/onboarding-flow.test.ts` (step gating) + empty-state render tests.
**Carry-over:** —

### Day 8 — `nightly/2026-07-07` — **Tighten the notification loop** — Status: ✅ COMPLETE (https://github.com/pcettina/OutTheGroupchat/pull/148, 2026-07-20)
**Epic:** Make the pull-back-in mechanics actually reachable and one-tap.
**Goal:** Users can star a Crew member's intents; the daily prompt deep-links straight into a pre-filled Intent; the privacy picker tells the truth about anonymity.
**Depends on:** nothing (per-member dispatch already runs server-side).
**Tasks:**
- **[M1] Per-member flag UI** — *modify* `src/app/crew/page.tsx` + `src/app/profile/[userId]/page.tsx` to add a star/bell toggle writing `NotificationPreference.perMemberTargets` via `PATCH /api/users/notification-preferences`. *Acceptance:* toggling flags the member; flagged member's Intent fires the existing dispatch.
- **[S1] Daily-prompt deep link + form prefill** — *modify* `src/lib/notifications/daily-prompt.ts` (actionUrl → `/intents/new?window=EVENING`) + `src/components/intents/IntentCreateForm.tsx` to accept query-param defaults. *Acceptance:* prompt → one tap to a pre-filled form.
- **[S2] Anonymous-floor live feedback** — *modify* `src/components/privacy/PrivacyPickerModal.tsx` to query a lightweight contributor count for the chosen cell/venue and disable Anonymous with the R14 tooltip when N<3. *Acceptance:* Anonymous disabled+explained below 3 contributors.
- **[T1] Tests (Wave 1)** — extend notification-preferences + privacy-picker tests.
**Carry-over:** —

### Day 9 — `nightly/2026-07-08` — **Search comes alive + Topic discovery** — Status: ✅ COMPLETE (https://github.com/pcettina/OutTheGroupchat/pull/149, 2026-07-20)
**Epic:** Mount the orphaned search surface and add a browse-by-Topic discovery page.
**Goal:** `/search` works against `/api/search`; users browse Topics with live "N Crew signaled" counts.
**Depends on:** nothing (search route + components already exist, unmounted).
**Tasks:**
- **[M1] Search page** — *create* `src/app/search/page.tsx` mounting `SearchResults`/`SearchFilters`/`FilterChip` wired to `GET /api/search`; add nav entry. *Acceptance:* people-first results render; filters work; empty state present.
- **[M2] Topic discovery** — *create* `src/app/topics/page.tsx` + extend `GET /api/topics` (or add a counts query) to return live signaled-Intent counts per Topic. *Acceptance:* topics list with counts; tapping a Topic deep-links to recommendations/intent.
- **[T1] Tests (Wave 1)** — *create* `src/__tests__/api/topics-counts.test.ts` + search page mount test.
**Carry-over:** Topic tiles deep-link to `/intents/new` **without topic prefill** — `IntentCreateForm` currently reads only `?window=`; no topic query param exists. Href is centralized in `buildTopicIntentHref()` (`src/app/topics/topicsPageLogic.ts`) for a one-line fix once the form accepts a topic param. Venue results in `/search` render non-navigable (no venue route exists yet).

### Day 10 — `nightly/2026-07-09` — **Growth: FoF Crew suggestions + ping nearby** — Status: ✅ COMPLETE (https://github.com/pcettina/OutTheGroupchat/pull/150, 2026-07-21)
**Epic:** Reuse the FoF graph for friend suggestions; let users nudge nearby checked-in Crew.
**Goal:** "People you may know" from the FoF graph; one-tap ping to nearby active Crew.
**Depends on:** FoF graph lib + check-ins exist. **Day 5 (`UserBlock`)** for the blocked-exclusion clause — if `UserBlock` is somehow absent (Day 5 slipped), degrade gracefully (skip the blocked filter, don't fail).
**Tasks:**
- **[M1] Crew suggestions** — *create* `src/app/api/crew/suggestions/route.ts` reusing `src/lib/heatmap/fof-graph.ts` (rank by mutual count; exclude existing Crew + blocked users) + a suggestions block on `src/app/crew/page.tsx`. *Acceptance:* returns ranked FoF, excludes existing Crew and (if Day 5 landed) blocked users, sends Crew request inline.
- **[M2] Ping nearby Crew** — *create* `src/app/api/checkins/ping/route.ts` (notify active checked-in Crew near the caller) + a button on `src/components/checkins/NearbyCrewList.tsx`. Rate-limit via the existing `checkRateLimit` (`src/lib/rate-limit.ts`). *Acceptance:* ping creates notifications for nearby active Crew only; rate-limited.
- **[T1] Tests (Wave 1)** — *create* `src/__tests__/api/crew-suggestions.test.ts` + `checkins-ping.test.ts`.
**Carry-over:** — (all 3 tasks landed green, no functional carry-over). Also carried a security fix — added a `getServerSession` 401 guard to the previously-unauthenticated `GET /api/feed/comments`. Follow-up: `GET /api/checkins/feed` returns a bare array while consumers expect `{ items }`; patched defensively in `NearbyCrewList` but should be normalized (see §3 / Day-10 report recommendation).

### Day 11 — `nightly/2026-07-10` — **Meetup depth: edit/cancel + .ics + @mentions** — Status: ✅ COMPLETE (https://github.com/pcettina/OutTheGroupchat/pull/151, 2026-07-22)
**Epic:** Round out the durable Meetup surface.
**Goal:** Hosts edit/cancel (attendees notified); attendees add to calendar; comments support @mentions.
**Depends on:** Meetup PATCH/DELETE already exist; feed comments already exist.
**Tasks:**
- **[M1] Edit/cancel UI + notify** — *create* an edit/cancel modal under `src/components/meetups/` wired to existing PATCH/DELETE; fire attendee notifications + Pusher "cancelled" broadcast. *Acceptance:* host-only; attendees notified on change/cancel.
- **[S1] .ics export** — *create* `src/app/api/meetups/[id]/ics/route.ts` + "Add to calendar" button on meetup detail. *Acceptance:* valid VCALENDAR with time/venue.
- **[S2] @mentions** — *modify* the feed/meetup comment pipeline to parse `@handle`, link it, and create a mention notification. *Acceptance:* mention creates a notification; renders as a link.
- **[T1] Tests (Wave 1)** — *create* `src/__tests__/api/meetup-ics.test.ts` + mention-parse + edit/cancel-notify tests.
**Carry-over:** —

### Day 12 — `nightly/2026-07-11` — **Profile + auth depth** — Status: ✅ COMPLETE (https://github.com/pcettina/OutTheGroupchat/pull/152, 2026-07-23)
**Epic:** Avatars, stronger sessions, and login abuse protection.
**Goal:** Users upload an avatar (degrades gracefully without storage env); sessions have explicit timeout; failed logins back off.
**Depends on:** nothing code-side (avatar needs a storage env to fully activate — build to degrade gracefully + flag the env need).
**Tasks:**
- **[M1] Avatar upload** — *create* `src/app/api/profile/avatar/route.ts` + storage client wrapper + profile UI; surface avatar in Crew/feed/attendee lists. *Acceptance:* upload sets `User.image`; missing storage env → graceful "configure storage" path, not a crash.
- **[S1] Session timeout config** — *modify* NextAuth options (`src/lib/auth.ts`) to set explicit `session.maxAge`/idle expiry + a test asserting it.
- **[M2] Failed-login limiting** — *modify* the credentials path to track per-identity failed attempts via the existing `checkRateLimit`/`src/lib/rate-limit.ts` and back off after a threshold. *Acceptance:* N failures → temporary lock/backoff; resets on success. **(Carry-over-eligible** — if all three feature tasks can't land green, ship M1+S1 and carry M2 per §0.)
- **[T1] Tests (Wave 1)** — *create* `src/__tests__/api/avatar.test.ts` + auth session/lockout tests.
**Carry-over:** —

### Day 13 — `nightly/2026-07-12` — **Heatmap polish + GDPR deletion** — Status: ✅ COMPLETE (https://github.com/pcettina/OutTheGroupchat/pull/153, 2026-07-24)
**Epic:** Finish deferred heatmap sub-questions and ship account deletion.
**Goal:** R22 zoom threshold finalized + R24 anchor priority 2 + z<10 perf; users can permanently delete their account and all location history.
**Depends on:** heatmap built; profile built.
**Tasks:**
- **[M1] Heatmap finalize** — *modify* `src/components/heatmap/HeatmapMap.tsx` + `src/lib/heatmap/anchor-select.ts`: lock the R22 density→marker zoom threshold, add R24 priority-2 anchor tier, tune render budget at z<10. *Acceptance:* documented threshold; priority-2 anchor resolves; no jank at low zoom in profiling notes.
- **[M2] GDPR account deletion** — *create* `src/app/api/users/me/delete/route.ts` + confirm-flow UI; cascade across Crew/Meetup/CheckIn/Intent/HeatmapContribution/Notification; location-data retention disclosure. *Acceptance:* deletion removes all user rows + presence/location history; confirm-gated.
- **[T1] Tests (Wave 1)** — *create* `src/__tests__/api/account-deletion.test.ts` (cascade coverage) + anchor-priority test.
**Carry-over:** —

### Day 14 — `nightly/2026-07-13` — **PWA + share previews + safe schema hygiene** — Status: ✅ COMPLETE (https://github.com/pcettina/OutTheGroupchat/pull/154, 2026-07-25)
**Epic:** Installability, shareable dynamic pages, and a *conservative* schema audit.
**Goal:** Installable PWA with offline shell; dynamic pages have OG previews; only provably-isolated dead schema retired (build stays green); checklist reconciled.
**Depends on:** end of plan.
**Sequencing:** do M1 + S1 first. M2 is **gated and optional** — only proceed if the grep-gate passes; if any candidate is entangled, DEFER it to §3 and ship the rest green. Never let a schema change leave the build red on the final night.
**Tasks:**
- **[M1] PWA** — *create* `public/manifest.json` + install-prompt component + a basic offline shell / service-worker caching strategy. *Acceptance:* installable; offline shell renders.
- **[S1] Share previews + stale-comment sweep + checklist** — *modify* dynamic pages (`meetups/[id]`, `profile/[userId]`, `subcrews/[id]`) to emit OG/Twitter metadata; remove the stale `/api/ai` comment references in `src/types/index.ts` (so audits don't false-positive on AI revival); reconcile `docs/LAUNCH_CHECKLIST.md`. *Acceptance:* OG tags render; checklist reflects the 2-week deliveries.
- **[M2] Gated dead-schema retirement (DO NOT trust a pre-baked list)** — *modify* `prisma/schema.prisma` to remove a model **only if it passes BOTH gates**: (a) `grep -rn "prisma\.<model>" src/` excluding `_archive` returns nothing, AND (b) the model name does NOT appear as a relation-field TYPE on any kept/live model (`User`, `Venue`, `Meetup`, `CheckIn`, `Crew`, `Trip`, `Activity`, etc.). **Known-unsafe — keep:** `City` (live FK on Venue/Meetup/CheckIn), `Post` (live `User.posts` back-relation). **Entangled — DEFER to §3, do not touch here:** `Poll`, `PollResponse`, `Vote`, `SurveyResponse`, `ActivityRating`, `ItineraryDay`, `ItineraryItem` (all have back-relations on live `User`/`Trip`/`Activity`/`Survey`). Only fully-isolated leaves (e.g. `DestinationCache`, re-verified) may go, in one idempotent additive-down migration. *Acceptance:* every removal passed both gates; `prisma validate` + full `npm run build` green; if nothing passes, M2 is a documented no-op and that's fine.
- **[T1] Tests (Wave 1)** — metadata + (post-cleanup) regression sweep.
**Carry-over:** — (all tasks landed green; M2 retired DestinationCache only)

> **🎉 All 14 Arc-1 Days are ✅ COMPLETE** (2026-07-25). Arc 1 is closed; **Arc 2 (§2b) is the live queue** as of 2026-07-27.

---

## 2b. Arc 2 schedule — Days 15–28 (`nightly/2026-07-28` → `nightly/2026-08-10`)

> **Why Arc 2 looks like this.** Arc 1 closed V1's *depth* gaps. Arc 2 closes the three gaps that remain load-bearing for a real beta: (a) the core loop has **no COORDINATE step** — there is no `Message` model and no chat UI anywhere, in a product called OutTheGroupchat; (b) the loop has **no working re-entry channel** — in-app notification rows require the user to already be in the app, and Resend bounces in prod; (c) Trust & Safety is **write-only** — users can report but no human can act. Days 15–26 ship those plus the smaller dead-ends (venue detail, invitation inbox, post-meetup loop, GDPR export, retention purge). Days 27–28 clean up geography and doc truth.
>
> Same rules as §2: sizes **L** multi-file feature, **M** single route/component, **S** tweak. "Create/Modify" are starting points; **no two tasks inside one Day write the same file**; reserved shared files (`setup.ts`, `API_STATUS.md`, `CURRENT_SPRINT.md`, `CODEMAP.md`, `LAUNCH_CHECKLIST.md`, `BUILD_PLAN.md`, `REFACTOR_PLAN.md`) are **Wave-3-only** and never appear in a task's Modify. **No new code may be added under the retired trip domain** (`src/app/api/trips`, `/activities`, `src/components/trips|surveys|voting`, `recommendation.service.ts`, `events.service.ts`) — deletions and migrations away from it only.
>
> **Scope note on the arc:** the ranked backlog held 15 Day-sized items for 14 slots. The compression taken is on multi-city (priority 9): **Day 27 ships the data layer + city selection in one green night**, and per-city hotness/venue seeding is carried to §3 as "Multi-city phase 2". Nothing else was trimmed or reordered.

### Day 15 — `nightly/2026-07-28` — **Group chat I: thread + message schema and REST API** — Status: ✅ COMPLETE (https://github.com/pcettina/OutTheGroupchat/pull/157, 2026-07-28)
**Epic:** Give formed groups a durable place to talk. Backend only — a correct, access-controlled message store before any UI exists.
**Goal:** A SubCrew member or Meetup attendee can create/resolve their group's thread and read + post messages over REST; a non-member gets 403 on every path.
**Depends on:** nothing new (`SubCrewMember` and `MeetupAttendee` already define membership).
**Scope note:** **group threads only — no DMs.** Scoping chat to already-formed SubCrews/Meetups is what keeps block/report enforcement simple (membership is the ACL) and is a deliberate product constraint, not a shortcut. Do not add a `USER`/DM scope.
**Tasks:**
- **[L1] Thread + Message models, access resolver, message routes** — *modify* `prisma/schema.prisma` (additive, idempotent): `enum MessageThreadScope { SUBCREW MEETUP }`; `model MessageThread { id, scope, subCrewId? @unique, meetupId? @unique, createdAt, updatedAt }` with optional relations to `SubCrew`/`Meetup` and their back-relations; `model Message { id, threadId, authorId, body @db.Text, createdAt, updatedAt }` with `@@index([threadId, createdAt])` and back-relations on `MessageThread` + `User`. *Create* `src/lib/chat/thread-access.ts` — `resolveThreadMembership(client, userId, threadId)` returning `{ threadId, scope, scopeId, memberIds } | null` (SubCrew → `SubCrewMember`, Meetup → `MeetupAttendee` with a non-`DECLINED` status), plus a pure `canPostToThread()` helper. *Create* `src/app/api/threads/[threadId]/messages/route.ts` — `GET` (cursor pagination, `?before=<messageId>&limit=1..50`, newest-first, author id/name/image hydrated) and `POST` (Zod `{ body: z.string().trim().min(1).max(2000) }`), both `getServerSession()`-guarded, `checkRateLimit(apiRateLimiter, 'chat-send:<userId>')` on POST, `captureException` on failure. *Acceptance:* non-member gets 403 on GET **and** POST; member GET returns messages newest-first with a working `nextCursor`; POST returns 201 with the persisted row; over-quota POST returns 429; `prisma validate` green.
- **[M1] Thread bootstrap + list route** — *create* `src/app/api/threads/route.ts` — `POST { scope: 'SUBCREW'|'MEETUP', scopeId }` get-or-creates the thread for a group the caller belongs to (idempotent via the `@unique` scope columns, never double-creates under a race — catch P2002 and re-read); `GET` lists the caller's threads with `{ threadId, scope, scopeId, title, lastMessage }`. Zod + auth + Sentry. *Acceptance:* two POSTs for the same SubCrew return the same `threadId`; a caller who is not in the group gets 403; `GET` omits groups the caller has left.
- **[T1] Tests (Wave 1)** — *create* `src/__tests__/lib/chat-thread-access.test.ts` (SubCrew member / Meetup attendee / declined attendee / stranger) + `src/__tests__/api/chat-messages.test.ts` (403 both verbs, pagination cursor, Zod body limits, 429, thread get-or-create idempotency). **Wave 3** adds `messageThread` + `message` mocks to `setup.ts`.
**Carry-over:** —

### Day 16 — `nightly/2026-07-29` — **Group chat II: chat UI + Pusher-optional realtime** — Status: ⬜ PENDING
**Epic:** Put the Day-15 store on screen, live where Pusher is configured and correct where it is not.
**Goal:** A SubCrew coordination panel and a Meetup detail page each render a working chat that sends, receives, and stays current — with Pusher when the env vars exist, by polling when they do not.
**Depends on:** Day 15 (thread + message API). **Hard requirement:** Pusher prod env vars are missing (§1a), so realtime must be strictly additive — **polling is the baseline path, not the fallback of last resort.**
**Tasks:**
- **[L1] Chat client** — *create* `src/components/chat/ChatPanel.tsx`, `src/components/chat/MessageList.tsx`, `src/components/chat/MessageComposer.tsx`, `src/components/chat/index.ts`, and `src/hooks/useThreadMessages.ts`. The hook owns all data flow: initial fetch, a 10s poll gated by the Page Visibility API (mirroring the R19 heatmap pattern), optimistic append on send with rollback on failure, and an **optional** subscribe through the existing `getPusherClient()` that is skipped entirely when it returns `null`. Reuse `src/components/ui/ErrorBanner.tsx` + `EmptyState.tsx`. *Acceptance:* with Pusher unconfigured the panel still shows new messages within one poll interval; send failure surfaces the error banner and rolls the optimistic row back; no `any`, no `console.*`.
- **[M1] Server broadcast + private-channel authorization** — *create* `src/lib/chat/realtime.ts` (`chatThreadChannel(threadId)` → `private-chat-thread-<threadId>`, and `broadcastNewMessage()` that **no-ops when `getPusherServer()` returns `null`** and never throws into the request path). *Modify* `src/app/api/threads/[threadId]/messages/route.ts` to broadcast after a successful persist. *Modify* `src/app/api/pusher/auth/route.ts` to authorize `private-chat-thread-<id>` **only** for users `resolveThreadMembership` accepts. *Acceptance:* POST still returns 201 when Pusher is unconfigured; a non-member is refused channel auth; a Pusher outage cannot fail a message send.
- **[M2] Mount the panel** — *modify* `src/components/subcrews/SubCrewCoordinationPanel.tsx` and `src/app/meetups/[id]/page.tsx` to bootstrap the thread via `POST /api/threads` and render `<ChatPanel />`. *Acceptance:* both surfaces show chat to members only; a non-member sees the existing surface unchanged, with no empty chat shell.
- **[T1] Tests (Wave 1)** — *create* `src/__tests__/lib/chat-realtime.test.ts` (channel naming; no-op + no-throw when the server client is null) + `src/__tests__/api/pusher-auth-chat.test.ts` (member authorized, non-member refused) + `src/__tests__/components/chat-panel-logic.test.ts` for the pure hook reducer (optimistic append, rollback, de-dupe of a polled message that already arrived over Pusher). **Note:** vitest only collects `*.test.ts` — keep component coverage as pure-function tests, not render harnesses.
**Carry-over:** —

### Day 17 — `nightly/2026-07-30` — **Group chat III: moderation, mentions, unread** — Status: ⬜ PENDING
**Epic:** Make chat safe and re-enterable before anyone is invited to use it.
**Goal:** Blocked pairs never see each other's messages, authors can delete their own, any message can be reported, `@name` notifies a thread member, and each thread carries an unread count.
**Depends on:** Days 15 + 16. Reuses `UserBlock` (Day 5), `src/lib/mentions.ts` (Day 11) and the `Report` model (Day 6).
**Tasks:**
- **[L1] Moderation + mentions on the message pipeline** — *modify* `prisma/schema.prisma` (additive): `Message.deletedAt DateTime?`; `model MessageRead { id, threadId, userId, lastReadAt, lastReadMessageId?, @@unique([threadId, userId]) }` with back-relations; add `MESSAGE` to `enum ReportTargetType` plus `Report.targetMessageId String?` + its optional relation and index (existing `targetUserId`/`targetMeetupId` stay untouched). *Create* `src/lib/chat/visibility.ts` — a **pure** function taking `(rows, viewerBlockSet)` and returning rows with blocked-author messages dropped and `deletedAt` rows tombstoned (body replaced, never returned). *Create* `src/lib/chat/mention-notify.ts` — resolves `extractMentionTokens()` against thread members only, skips self, skips blocked pairs, de-dupes per message, creates `SYSTEM` notifications deep-linking the thread. *Modify* `src/app/api/threads/[threadId]/messages/route.ts` to apply `visibility` on GET and call `mention-notify` on POST (fail-soft: a notification error never fails the send). *Create* `src/app/api/threads/[threadId]/messages/[messageId]/route.ts` — `DELETE` sets `deletedAt` for the **author only** (never a hard delete). *Acceptance:* a blocked pair sees none of each other's messages in either direction; a tombstoned message never returns body text over the wire; a non-author DELETE is 403; mentioning a non-member is inert; mentioning a member creates exactly one notification per message.
- **[M1] Unread counts** — *create* `src/app/api/threads/[threadId]/read/route.ts` (`PUT` upserts `MessageRead` to now; member-only; idempotent). *Modify* `src/app/api/threads/route.ts` so each listed thread carries `unreadCount` (messages after `lastReadAt`, excluding the caller's own and tombstoned rows). *Create* `src/components/chat/UnreadBadge.tsx`. *Acceptance:* `unreadCount` drops to 0 after `PUT` and a second `PUT` changes nothing; a caller's own messages never count as unread.
- **[M2] Moderation UI in the message list** — *modify* `src/components/chat/MessageList.tsx` to render mention runs via `tokenizeMentions()`, show "Message deleted" for tombstones, and add a per-message overflow menu: **Delete** on your own messages, **Report** on everyone else's (reusing `src/components/safety/ReportButton.tsx` with `targetType: 'MESSAGE'`). *Acceptance:* Delete appears only on own messages, Report only on others'; reporting a message persists a `Report` row with `targetMessageId` set.
- **[T1] Tests (Wave 1)** — *create* `src/__tests__/lib/chat-visibility.test.ts` (block both directions, tombstone body-stripping) + `src/__tests__/lib/chat-mention-notify.test.ts` (member-only, self-skip, blocked-skip, one-per-message) + `src/__tests__/api/chat-unread.test.ts` (count, idempotent PUT) + `src/__tests__/api/chat-message-delete.test.ts` (author-only, soft delete). **Wave 3** adds `messageRead` mocks to `setup.ts`.
**Carry-over:** —

### Day 18 — `nightly/2026-07-31` — **Web push I: VAPID + subscription store + service-worker handlers** — Status: ⬜ PENDING
**Epic:** Build the re-entry channel the loop is missing. The product's whole premise is pulling people out of the app and back at the right moment, and today there is no channel that reaches a user who is not already looking at the app (Resend bounces in prod — see §1a).
**Goal:** A browser can register a push subscription, the server can store and prune it, and the service worker can display and route a push — all degrading to a clean 503 when VAPID keys are unset.
**Depends on:** Day 14's `public/sw.js` exists and is registered in prod by `PwaManager.tsx`. **VAPID keys are self-generated** (`npx web-push generate-vapid-keys`) — this is explicitly *not* blocked on vendor credentials.
**Tasks:**
- **[L1] PushSubscription model + VAPID lib + subscribe route** — add the `web-push` + `@types/web-push` dependencies (commit the lockfile change). *Modify* `prisma/schema.prisma` (additive): `model PushSubscription { id, userId, endpoint @unique, p256dh, auth, userAgent?, createdAt, lastUsedAt?, @@index([userId]) }` + the `User` back-relation. *Create* `src/lib/push/vapid.ts` — reads `VAPID_PUBLIC_KEY` / `VAPID_PRIVATE_KEY` / `VAPID_SUBJECT`, exports `isPushConfigured()` and a lazily-configured sender; **never throws at import time when unset**. *Create* `src/app/api/push/subscribe/route.ts` — `POST` upserts by `endpoint` (Zod `{ endpoint, keys: { p256dh, auth } }`), `DELETE` removes by endpoint; auth + `checkRateLimit('push-subscribe:<userId>')` + Sentry. *Acceptance:* re-POSTing the same endpoint updates rather than duplicating; DELETE is idempotent; with VAPID env unset the route returns **503 with a configure hint and does not crash**; a subscription can only be deleted by its owner.
- **[M1] Public-key route** — *create* `src/app/api/push/public-key/route.ts` returning `{ publicKey }` for the configured VAPID public key, or 503 when unconfigured. *Acceptance:* returns the key when set; 503 when unset; **never** exposes the private key.
- **[S1] Service-worker push handlers** — *modify* `public/sw.js` to add a `push` listener (parse the JSON payload → `showNotification(title, { body, icon, data: { url } })`, falling back to a generic title on a malformed/absent payload) and a `notificationclick` listener (focus an existing client on the same origin if one exists, otherwise `clients.openWindow(data.url ?? '/')`). Bump `CACHE_VERSION` so the updated worker activates. *Acceptance:* both listeners registered; a payload-less push still shows a notification instead of throwing; the never-cache-`/api/*` rule from Day 14 is unchanged.
- **[T1] Tests (Wave 1)** — *create* `src/__tests__/lib/push-vapid.test.ts` (`isPushConfigured` true/false, no import-time throw) + `src/__tests__/api/push-subscribe.test.ts` (upsert-not-duplicate, owner-only delete, 401, 429, 503-when-unconfigured) + `src/__tests__/sw-push-handlers.test.ts` (static source assertions on `public/sw.js`: both listeners present, `CACHE_VERSION` bumped, `/api/` still never cached). **Wave 3** adds `pushSubscription` mocks to `setup.ts`.
**Carry-over:** —

### Day 19 — `nightly/2026-08-01` — **Web push II: opt-in UI + dispatch on the 3 existing triggers** — Status: ⬜ PENDING
**Epic:** Connect the Day-18 plumbing to the three notification triggers that already exist but can only ever write an in-app row.
**Goal:** A user opts into push from `/settings/notifications`, and `DAILY_PROMPT`, `PER_MEMBER_INTENT`, and `GROUP_FORMATION` each deliver a push alongside the in-app notification.
**Depends on:** Day 18. The three triggers already exist at `src/lib/notifications/daily-prompt.ts`, `src/lib/notifications/per-member-intent.ts`, and the `GROUP_FORMATION` dispatch inside `src/lib/subcrew/try-form.ts`.
**Tasks:**
- **[M1] Subscribe UI** — *create* `src/components/settings/PushSubscriptionToggle.tsx` (fetch the public key, request `Notification.requestPermission()`, register via the existing SW registration, POST the subscription; unsubscribe DELETEs) and *create* `src/components/settings/pushToggleLogic.ts` holding the pure state machine (`unsupported | unconfigured | denied | idle | subscribed`) so it is testable. *Modify* `src/app/settings/notifications/page.tsx` to mount the toggle above the existing per-trigger preference form. *Acceptance:* on a browser without `PushManager` the toggle renders a disabled explainer instead of throwing; with VAPID unset it renders "push not configured"; a denied permission is surfaced, not retried in a loop; subscribing then unsubscribing leaves no row.
- **[M2] Dispatch wiring** — *create* `src/lib/push/dispatch.ts` — `sendPushToUser(client, userId, { title, body, url })`: loads the user's subscriptions, sends via the Day-18 sender, **prunes endpoints that return 404/410**, and is a **silent no-op when `isPushConfigured()` is false**. *Modify* `src/lib/notifications/daily-prompt.ts`, `src/lib/notifications/per-member-intent.ts`, and `src/lib/subcrew/try-form.ts` to call it immediately after each creates its in-app `Notification` row, passing the same `actionUrl` the row already uses (so the daily prompt keeps deep-linking `/intents/new?window=…`). *Acceptance:* each of the three triggers attempts exactly one push per stored subscription for an opted-in user; a throwing or unconfigured push **never** fails or rolls back the in-app notification path; a 410 response removes that subscription row.
- **[T1] Tests (Wave 1)** — *create* `src/__tests__/lib/push-dispatch.test.ts` (no-op when unconfigured, 410 pruning, fail-soft on send error, one send per subscription) + `src/__tests__/components/push-toggle-logic.test.ts` (every state-machine branch) + extend the existing daily-prompt / per-member-intent / try-form tests to assert the dispatch call is made and that a rejecting dispatch leaves the notification row committed.
**Carry-over:** —

### Day 20 — `nightly/2026-08-02` — **Data-retention purge job (make the privacy policy true)** — Status: ⬜ PENDING
**Epic:** The published privacy policy (`/privacy` §9) currently states that expired Intent and HeatmapContribution rows persist until account deletion and that automatic purging is "on the list" before public beta. Ship the job and remove the caveat.
**Goal:** A scheduled, secret-guarded purge hard-deletes expired location and intent data on a documented cadence, and §9 describes what the code actually does.
**Depends on:** nothing. **Note:** `src/app/api/cron/route.ts` today only expires trip-era invitations/surveys/voting sessions — that is legacy-domain maintenance, **not** retention. Do **not** extend it; this is a new, separate route so the retention windows live in one auditable place.
**Tasks:**
- **[M1] Purge lib + cron route** — *create* `src/lib/retention/purge.ts` exporting a single `RETENTION` constant block (documented windows for expired `Intent`, expired `HeatmapContribution`, stale `CheckIn` past `activeUntil`, and read `Notification` rows) and `purgeExpiredData(client, now)` doing batched `deleteMany` calls and returning per-model counts. Injectable clock, no `Date.now()` inside the logic. *Create* `src/app/api/cron/purge-retention/route.ts` with the **same `CRON_SECRET` bearer guard shape** as the existing cron routes (500 when the secret is unset, 401 on mismatch), Sentry + pino on failure. *Acceptance:* returns per-model counts; a second immediate run returns all zeros (idempotent); a row whose `expiresAt`/`activeUntil` is in the future is never deleted; 401 without a valid bearer.
- **[S1] Register the schedule** — *modify* `vercel.json` to add `{ "path": "/api/cron/purge-retention", "schedule": "0 4 * * *" }` to `crons` and a matching `functions` `maxDuration` entry alongside the existing cron entries. *Acceptance:* JSON parses; the new path appears exactly once; existing cron entries unchanged.
- **[S2] Make the policy truthful** — *modify* `src/app/privacy/page.tsx` §9 to state the live purge cadence and the concrete retention windows, and remove the "we do not yet run a scheduled job" / "is on the list before public beta" language. *Acceptance:* no "not yet" retention claim remains anywhere on the page, and every window quoted in §9 matches the corresponding `RETENTION` value M1 defines (read-only reference — **S2 writes only `src/app/privacy/page.tsx`**; the [T1] test asserts the pairing).
- **[T1] Tests (Wave 1)** — *create* `src/__tests__/lib/retention-purge.test.ts` (each window's boundary, nothing-unexpired-deleted, idempotency, count shape) + `src/__tests__/api/cron-purge-retention.test.ts` (missing secret → 500, bad bearer → 401, happy path counts). **Wave 3** adds any missing `deleteMany` mocks to `setup.ts`.
**Carry-over:** —

### Day 21 — `nightly/2026-08-03` — **Admin console I: shared admin guard + report queue** — Status: ⬜ PENDING
**Epic:** Trust & Safety is currently write-only — `POST /api/reports` works, `GET /api/reports` is admin-gated by an inline env parse, and there is no UI anywhere. For a product that shares location, "users can report but no human can act" is a launch blocker.
**Goal:** An operator listed in `ADMIN_USER_IDS` can open `/admin` and work a filterable queue of reports; everyone else cannot reach it.
**Depends on:** Day 6 (`Report` model + `GET /api/reports`). **Ops dependency:** `ADMIN_USER_IDS` must be set in prod for this to render for anyone (§1a) — build it so an unset var means "no admins", never "everyone".
**Tasks:**
- **[L1] Shared admin guard + queue API** — *create* `src/lib/admin/is-admin.ts` — parses `ADMIN_USER_IDS` **inside** the function (never at module scope, so tests can `stubEnv`), exports `isAdminUserId(id)` and `requireAdmin(session)`; an unset or empty var yields **no** admins. *Create* `src/app/api/admin/reports/route.ts` — `GET` with Zod `{ status?, targetType?, page, limit }`, newest-first, hydrating reporter + target (user / meetup / message) summaries. *Modify* `src/app/api/reports/route.ts` to call the shared guard and delete its inline `process.env.ADMIN_USER_IDS` split so there is one source of truth. *Acceptance:* unset `ADMIN_USER_IDS` → every caller 403; a listed id gets a paginated queue; the inline parse no longer exists in `reports/route.ts`; existing report tests still pass.
- **[M1] Console shell + queue UI** — *create* `src/app/admin/page.tsx` (server component that calls `requireAdmin` and 404s non-admins rather than revealing the route's existence), `src/app/admin/adminPageLogic.ts` (pure filter/paging helpers), `src/components/admin/ReportQueue.tsx`, and `src/components/admin/index.ts`. *Acceptance:* an admin sees a status/target filterable queue with reporter, target, reason, details and age; a signed-in non-admin gets a 404; a signed-out visitor is redirected to sign-in.
- **[S1] Route protection** — *modify* `src/middleware.ts` to add `'/admin/:path*'` and `'/api/admin/:path*'` to the matcher (the matcher entries are load-bearing — an unlisted page is not session-gated). *Acceptance:* both entries present; no existing matcher entry removed or reordered.
- **[T1] Tests (Wave 1)** — *create* `src/__tests__/lib/admin-is-admin.test.ts` (unset → nobody, whitespace/comma handling, exact-match only, no module-scope caching across `stubEnv`) + `src/__tests__/api/admin-reports.test.ts` (401 unauth, 403 non-admin, filtered + paginated happy path) + a middleware-matcher assertion.
**Carry-over:** —

### Day 22 — `nightly/2026-08-04` — **Admin console II: resolution + enforcement** — Status: ⬜ PENDING
**Epic:** Turn the queue into actions — resolve a report with an audit trail, and suspend an account when the report warrants it.
**Goal:** An admin can move a report through its status lifecycle with a recorded reviewer and note, and can suspend/unsuspend a user who then cannot sign in.
**Depends on:** Day 21 (`requireAdmin`, `/admin`).
**Tasks:**
- **[L1] Resolution schema + resolve route** — *modify* `prisma/schema.prisma` (additive only): `Report.reviewedById String?` + its `User` relation, `Report.reviewedAt DateTime?`, `Report.resolutionNote String?`; and `User.suspendedAt DateTime?` + `User.suspendedReason String?`. *Create* `src/app/api/admin/reports/[reportId]/route.ts` — `PATCH` with Zod `{ status: 'REVIEWED'|'ACTIONED'|'DISMISSED', resolutionNote?: string }`, writing `reviewedById`/`reviewedAt`, admin-guarded, Sentry. *Acceptance:* non-admin 403; a terminal report (`ACTIONED`/`DISMISSED`) cannot be re-opened → 400; the audit fields are always written on a successful transition.
- **[M1] Suspension + sign-in enforcement** — *create* `src/app/api/admin/users/[userId]/suspend/route.ts` (`POST` sets `suspendedAt`/`suspendedReason`, `DELETE` clears them; admin-guarded; an admin cannot suspend themselves). *Modify* `src/lib/auth.ts` so the credentials `authorize` path rejects a user with a non-null `suspendedAt` with a distinct error, leaving the Day-12 login backoff intact. *Acceptance:* a suspended user cannot sign in; lifting the suspension restores sign-in; self-suspension returns 400. **Gotcha:** next-auth v4's real `authorize` lives at `provider.options.authorize`, not the top-level stub — assert against that in the test.
- **[M2] Report detail + action UI** — *create* `src/app/admin/reports/[reportId]/page.tsx` and `src/components/admin/ReportDetailPanel.tsx`: full report context, a resolution-note field, the three status actions, and a suspend/unsuspend control when the target is a user. Admin-guarded server-side like Day 21. *Acceptance:* actions call the two routes above and reflect the new state on reload; a non-admin gets a 404.
- **[T1] Tests (Wave 1)** — *create* `src/__tests__/api/admin-report-resolution.test.ts` (403, valid transitions, terminal-state 400, audit fields written) + `src/__tests__/api/admin-suspend.test.ts` (suspend/lift, self-suspend 400, suspended user rejected by `authorize`).
**Carry-over:** —

### Day 23 — `nightly/2026-08-05` — **Venue detail route `/venues/[venueId]`** — Status: ⬜ PENDING
**Epic:** Close the recommendations dead-end. Venues are the object the whole hotness signal points at, yet there is nowhere to land on one — search renders venue rows that are not navigable (an explicit Day-9 carry-over) and recommendations are terminal cards.
**Goal:** Every venue row in the app links to a real page that shows what is happening there and offers a one-tap way to signal intent for it.
**Depends on:** Day 1 (`computeHotnessBoost`), Day 2 (`HotNowBadge`). `/api/venues/:path*` is already in the middleware matcher; the `/venues` **page** is not.
**Tasks:**
- **[M1] Venue detail API** — *create* `src/app/api/venues/[venueId]/route.ts` — `GET` returns the venue, its current hotness boost via `computeHotnessBoost`, upcoming non-cancelled Meetups at that venue that the caller is allowed to see (respecting `MeetupVisibility` + the block filter), and a **count-only** live-Intent signal. Auth + Zod + rate-limit + Sentry. *Acceptance:* unknown id → 404; unauthenticated → 401; the response contains **no** contributor identities and honours the R14 anonymity floor (below 3 contributors it reports no count rather than a revealing one).
- **[M2] Venue page** — *create* `src/app/venues/[venueId]/page.tsx`, `src/app/venues/[venueId]/venuePageLogic.ts` (pure formatters/derivations), `src/components/venues/VenueDetail.tsx`, `src/components/venues/index.ts`. Render name, category, address, the `HotNowBadge` when the boost clears the threshold, upcoming meetups, and a "signal an intent here" CTA linking `/intents/new?topic=<topicId>&venueId=<id>`. Reuse `ErrorBanner`/`EmptyState`. *Acceptance:* renders from the Day-23 API, shows an empty state when nothing is scheduled, and never shows a hot badge on a neutral venue.
- **[S1] Make venue rows navigable + accept the venue prefill** — *modify* `src/components/search/SearchResults.tsx` so `venue` results link to `/venues/[venueId]` (closing the Day-9 carry-over), *modify* `src/components/subcrews/RecommendationsList.tsx` so each recommendation links to the same route, and *modify* `src/components/intents/IntentCreateForm.tsx` to read `?venueId=` alongside the existing `?window=` / `?topic=` params. *Modify* `src/middleware.ts` to add `'/venues/:path*'` to the matcher. *Acceptance:* no non-navigable venue row remains in search or recommendations; an unknown `?venueId=` is ignored rather than breaking the form. (The M2 CTA works either way — an unrecognised param is inert.)
- **[T1] Tests (Wave 1)** — *create* `src/__tests__/api/venue-detail.test.ts` (404, 401, visibility + block filtering, R14 floor suppression) + `src/__tests__/venue-page-logic.test.ts` (pure derivations, badge threshold) + a form-prefill assertion for `?venueId=`.
**Carry-over:** —

### Day 24 — `nightly/2026-08-06` — **Meetup-domain invitation inbox** — Status: ⬜ PENDING
**Epic:** `MeetupInvite` rows are written by `POST /api/meetups/[id]/invite` and then go nowhere — there is no inbox. The `/invitations` nav link was removed because the only `/api/invitations` route is legacy **trip** domain (`TripInvitation` → `Trip`, whose detail page no longer exists). Build the real one.
**Goal:** A user sees pending meetup invites in one place, accepts or declines them, and the signup flow stops touching the trip-era invitation API.
**Depends on:** `MeetupInvite` + `MeetupAttendee` + the `InviteStatus` enum (`PENDING`/`ACCEPTED`/`DECLINED`/`EXPIRED`) all already exist.
**Scope note:** this Day **removes** the last app-code caller of the legacy trip invitation API; it must not add any new code under the trip domain. `src/app/api/invitations/**` itself is left in place for the §3 legacy-domain migration.
**Tasks:**
- **[M1] Invitation API** — *create* `src/app/api/meetups/invitations/route.ts` (`GET` the caller's `PENDING` invites, hydrating meetup + inviter, excluding invites from blocked users and invites to cancelled meetups) and *create* `src/app/api/meetups/invitations/[inviteId]/route.ts` (`PATCH { action: 'ACCEPT' | 'DECLINE' }` — accept sets `ACCEPTED` and upserts a `GOING` `MeetupAttendee`; decline sets `DECLINED`). Auth + Zod + rate-limit + Sentry. *Acceptance:* only the invitee may act (anyone else 403); accepting twice yields exactly one attendee row; acting on an `EXPIRED` invite returns 409; declining never creates an attendee.
- **[M2] Inbox page + nav** — *create* `src/app/invitations/page.tsx` and `src/components/meetups/InvitationInbox.tsx`; *modify* `src/components/Navigation.tsx` to restore an `/invitations` entry (desktop + mobile menus) carrying a pending-count badge. *Acceptance:* pending invites render with accept/decline; the empty state explains what invitations are; the nav badge count matches the API; the restored link points at the meetup-domain inbox, not `/api/invitations`.
- **[S1] Retire the legacy signup path** — *modify* `src/app/auth/signup/page.tsx` to stop calling `GET /api/invitations` and `PATCH /api/invitations/[id]` on `?invitation=true`, and instead route the new user to `/invitations` after account creation. *Acceptance:* `grep -n "api/invitations" src/app/auth/signup/page.tsx` returns nothing; the non-invitation signup path is byte-for-byte unaffected.
- **[T1] Tests (Wave 1)** — *create* `src/__tests__/api/meetup-invitations.test.ts` (invitee-only, accept idempotency, decline, expired 409, block + cancelled-meetup filtering) + `src/__tests__/components/invitation-inbox-logic.test.ts` (pure badge-count + grouping helpers).
**Carry-over:** —

### Day 25 — `nightly/2026-08-07` — **Post-meetup: close the loop so it compounds** — Status: ⬜ PENDING
**Epic:** Nothing survives a meetup today. The funnel ends at "you went", so the loop never compounds into a habit. Add confirmation, a lightweight recap, and a seeded re-signal.
**Goal:** An attendee confirms they actually went; the feed shows a recap; a day later the group is prompted to signal the same Topic again.
**Depends on:** Day 3 (SubCrew → Meetup graduation gives the Meetup its originating `Topic` via the `subCrew` back-relation), Day 25 uses `MeetupAttendee.checkedInAt` which already exists — **no new model is needed.**
**Tasks:**
- **[M1] Attendance confirmation** — *create* `src/app/api/meetups/[id]/attendance/route.ts` — `POST` sets the caller's own `MeetupAttendee.checkedInAt`; `DELETE` clears it. Only attendees, only after the meetup's `scheduledAt`, never on a cancelled meetup. Auth + Zod + rate-limit + Sentry. *Acceptance:* non-attendee 403; confirming before `scheduledAt` returns 400; repeat POST is idempotent (timestamp preserved, not bumped).
- **[M2] Recap on the feed** — *modify* `src/app/api/feed/route.ts` to emit a `meetup_recap` item for meetups that ended within the recap window and have ≥1 confirmed attendee, carrying the confirmed attendees' avatars; *modify* `src/components/feed/FeedItemTypes.ts` to add the type and *modify* `src/components/feed/FeedItem.tsx` to render it. *Acceptance:* a recap appears only for a past meetup with ≥1 confirmation, only to viewers permitted by the meetup's `visibility`, and never includes a user the viewer has blocked (or who blocked them); a meetup with zero confirmations produces no recap.
- **[M3] "Signal again" prompt** — *create* `src/app/api/cron/post-meetup-prompt/route.ts` (`CRON_SECRET` bearer guard, same shape as the other cron routes): for meetups that ended in the last 24h with ≥1 confirmed attendee **and** an originating SubCrew, create one `SYSTEM` notification per confirmed attendee deep-linking `/intents/new?topic=<topicId>`, and dispatch push via `src/lib/push/dispatch.ts`. *Modify* `vercel.json` to schedule it daily with a `functions` `maxDuration` entry. *Acceptance:* exactly one prompt per attendee per meetup (re-running the job creates no duplicates); meetups with no SubCrew (hence no Topic) are skipped, not defaulted.
- **[T1] Tests (Wave 1)** — *create* `src/__tests__/api/meetup-attendance.test.ts` (403, too-early 400, idempotency) + `src/__tests__/api/cron-post-meetup-prompt.test.ts` (401, no-SubCrew skip, no-duplicate on re-run) + a feed-recap test covering the visibility + block + zero-confirmation cases.
**Carry-over:** —

### Day 26 — `nightly/2026-08-08` — **GDPR data export (the sibling of erasure)** — Status: ⬜ PENDING
**Epic:** Day 13 shipped erasure at `/settings/account`. Access/portability is the other half of the same obligation, and the privacy policy points at both.
**Goal:** A user downloads a complete, versioned JSON export of their own data that leaks nothing about anyone else.
**Depends on:** Day 13 (`/settings/account` page + `DELETE /api/users/me/delete`).
**Tasks:**
- **[M1] Export document builder** — *create* `src/lib/gdpr/build-export.ts` — a **pure** function taking pre-fetched rows and returning a versioned document (`schemaVersion`, `exportedAt`, then sections: profile, crew, intents, subcrews, meetups + attendance, check-ins, heatmap contributions, notification preferences, push subscriptions (endpoint hashes only), reports filed, and the caller's **own** chat messages). Redaction rules are enforced here: counterpart users appear as `{ id, displayName }` only — **never** `email`, and never another user's message bodies, location cells or device data. *Acceptance:* given fixtures containing other users' emails and messages, the output contains neither; `schemaVersion` is stable and asserted.
- **[M2] Export route** — *create* `src/app/api/users/me/export/route.ts` — `GET`, auth-guarded, one batched read across the caller's domains, piped through the builder, returned as `application/json` with `Content-Disposition: attachment; filename="otg-export-<date>.json"`. Rate-limited on a deliberately **low** quota (`data-export:<userId>`) since it is an expensive read; Sentry on failure. *Acceptance:* 401 unauth; 200 with the attachment header; a second immediate call returns 429; the payload validates against the builder's `schemaVersion`.
- **[S1] Download UI** — *modify* `src/app/settings/account/page.tsx` to add a "Download my data" section **above** the existing danger zone, with an in-flight disabled state and an error message on failure. *Acceptance:* the button downloads the file; the delete-account danger zone is unchanged and still type-to-confirm gated.
- **[T1] Tests (Wave 1)** — *create* `src/__tests__/lib/gdpr-build-export.test.ts` (no foreign email, no foreign message bodies, every section present, stable `schemaVersion`) + `src/__tests__/api/data-export.test.ts` (401, attachment header, 429 on the second call).
**Carry-over:** —

### Day 27 — `nightly/2026-08-09` — **Multi-city: break the NYC-only assumption** — Status: ⬜ PENDING
**Epic:** `src/lib/intent/neighborhoods.ts` is a thin re-export of an NYC-only generator, so every non-NYC user has **no valid `cityArea`** — which silently breaks Interest-heatmap contribution and the hotness signal for them. Make geography a registry instead of a constant.
**Goal:** A user outside NYC can pick their city, get real neighborhoods, create a valid Intent, and see a heatmap centred on the right place.
**Depends on:** nothing new. **Scope discipline:** this is the one-night half of a two-night idea. Per-city hotness/venue seeding and per-`cityArea` Pusher channels are **explicitly out of scope** and carried to §3 as "Multi-city phase 2" — do not start them here.
**Tasks:**
- **[L1] City registry + backward-compatible re-export** — *create* `src/lib/intent/city-registry.ts` — a `Record<CitySlug, { slug, label, centroid: { lat, lng }, neighborhoods: Neighborhood[] }>` seeded from the existing NYC generator plus at least two additional cities, exporting `DEFAULT_CITY_SLUG`, `getCity(slug)`, `listCities()`, `getNeighborhoodsForCity(slug)`, and `resolveCityForAreaSlug(areaSlug)`. *Modify* `src/lib/intent/neighborhoods.ts` to re-export from the registry while **keeping every currently exported name and signature** (`Neighborhood`, `NeighborhoodSlug`, `NYC_NEIGHBORHOODS`, `isNeighborhoodSlug`, `getNeighborhoodCentroid`). *Acceptance:* `isNeighborhoodSlug` is still true for **every** existing NYC slug (assert the full list, not a sample); a new-city slug resolves; an unknown slug returns `null`/`false` rather than throwing; no existing caller changes.
- **[M1] City selection in the Intent form** — *modify* `src/components/intents/IntentCreateForm.tsx` to add a city selector that drives the neighborhood dropdown, defaulting to `?city=` when present, otherwise `DEFAULT_CITY_SLUG`. *Acceptance:* switching city repopulates the neighborhood list and clears a now-invalid selection; a non-NYC user can submit an Intent whose `cityArea` passes server validation.
- **[M2] Cities API + city-aware map centring** — *create* `src/app/api/cities/route.ts` (`GET` returns the registry's cities with neighborhood counts; auth + Sentry). *Modify* `src/components/heatmap/HeatmapMap.tsx` to centre on the selected city's registry centroid instead of a hardcoded NYC centre, falling back to `DEFAULT_CITY_SLUG` when unknown. *Acceptance:* `/api/cities` lists every registry city exactly once; the map centres on the selected city; the Day-13 render budget and the `VENUE_MARKER_MIN_ZOOM = 15` R22 lock are untouched.
- **[T1] Tests (Wave 1)** — *create* `src/__tests__/lib/city-registry.test.ts` (full NYC-slug backward-compat sweep, multi-city lookup, unknown-slug null, unique slugs, every city has a centroid) + `src/__tests__/api/cities.test.ts`.
**Carry-over:** —

### Day 28 — `nightly/2026-08-10` — **Doc truth + the last quality-checklist rows** — Status: ⬜ PENDING
**Epic:** End the arc by making the written record match the code and clearing the last unchecked quality rows (`docs/LAUNCH_CHECKLIST.md` §8.5/§8.6): auth-flow E2E, inline form-validation errors, keyboard-nav + screen-reader pass.
**Goal:** No README or doc claims a shipped ceiling the code passed weeks ago; auth forms explain their own errors; dialogs and nav are keyboard- and screen-reader-operable; the signup→verify→signin path is covered by a test.
**Depends on:** end of arc. **Sequencing:** M2 and M3 are the substantive tasks — if the night runs long, ship those and carry M1, since a stale doc is cheaper than an inaccessible dialog.
**Tasks:**
- **[M1] Doc-truth pass** — *modify* the repo-root `README.md` and `outthegroupchat-travel-app/README.md`: both currently present "V1 Phases 0–4b shipped" as the ceiling, which predates 28 Days of delivery. Restate the actual shipped surface, the current stack (Next 14 / Prisma / Neon / NextAuth / Pusher-optional), and verify every documented npm script exists in `package.json`. *Acceptance:* neither README claims "V1 Phases 0–4b" as the current state; every command shown in either README resolves to a real `package.json` script. **Wave 3** separately reconciles the reserved status docs (`docs/LAUNCH_CHECKLIST.md` — including its stale trip-era rows and the stale "Open PRs as of 2026-05-09" block — plus `API_STATUS.md` / `CURRENT_SPRINT.md` / `CODEMAP.md`); feature tasks must not touch them.
- **[M2] Inline form-validation errors (§8.5)** — *modify* `src/app/auth/signup/page.tsx` and `src/app/auth/signin/page.tsx` to render per-field validation messages tied to their inputs via `aria-describedby` + `aria-invalid`, instead of a single generic banner. *Acceptance:* an invalid email and a too-short password each produce a message adjacent to their own field; the message element is referenced by that input's `aria-describedby`; submitting a valid form is unchanged.
- **[M3] Keyboard nav + screen-reader pass (§8.6)** — *modify* `src/components/ui/Dialog.tsx` (focus trap, Escape to close, `role="dialog"` + `aria-modal`, focus restored to the trigger on close) and *modify* `src/components/Navigation.tsx` (visible focus rings, correct tab order through desktop + mobile menus, `aria-expanded`/`aria-current` on the menu trigger and active link). Reuse whatever already lives in `src/components/accessibility/`. *Acceptance:* every dialog traps focus and restores it on close; the whole nav is reachable and operable by keyboard alone with a visible focus indicator at each stop.
- **[T1] Auth-flow E2E + focus tests (Wave 1)** — *create* `src/__tests__/integration/auth-flow.test.ts` driving signup → verification token → signin **at the route-handler level** (no browser: call the handlers in sequence against the mocked client) + *create* `src/__tests__/components/dialog-focus.test.ts` for the pure focus-order/trap helpers extracted from `Dialog.tsx`. *Acceptance:* the E2E test fails if any step of the signup→verify→signin chain regresses.
**Carry-over:** —

---

## 3. Backlog — beyond the two arcs (multi-session or ops-gated)

**Not scheduled** because each exceeds a single nightly, needs credentials the agent cannot self-provision, or was trimmed out of Arc 2 for slot reasons. Promote into Arc 3 once Days 15–28 land. *(Group chat and web push were promoted out of this list into Days 15–17 and 18–19 respectively on 2026-07-27.)*

**Ops-gated (needs credentials or vendor config — see §1a):**
- **OAuth providers (Google/Apple)** (M, needs OAuth app client id + secret per provider).
- **Heatmap real-time push via per-`cityArea` Pusher channels** (R23 v1.5 — needs the 6 Pusher prod env vars).

**Multi-session engineering:**
- **Multi-city phase 2** — the half deliberately trimmed from Day 27: per-city hotness windows and venue seeding, per-city recommendation defaults, and per-`cityArea` channel naming. Day 27 ships the registry + selection; this is everything downstream of it.
- **Embedding-based intent classifier** (R9 v1.5 — replaces the keyword dictionary in `src/lib/intent/topic-classifier.ts`).
- **DB-backed Topic→Places map + hotness config + admin tuning surface** (R15/R18 v1.5 — promotes `src/lib/intent/topic-places-map.ts` and `src/lib/hotness/config.ts` out of static TS; the Day 21–22 `/admin` console is the natural host).
- **Major dependency upgrades** Next 14→16, React 18→19, Prisma 5→7 (`docs/UPGRADE_PLAN.md`) — staged, one major per night, full-suite-gated.
- **Legacy trip/discover/inspiration rescope-or-remove** (half-removed stack still referenced by feed/discover/cron; Day 24 removes the last app-code caller of `/api/invitations` but leaves the routes standing). This is a **multi-night migration** and is the prerequisite for retiring the entangled dead schema (`Poll`, `PollResponse`, `Post`, `Vote`, `SurveyResponse`, `ActivityRating`, `ItineraryDay`, `ItineraryItem`) — each has a back-relation on a live `User`/`Trip`/`Activity`/`Survey` model, so removal is **surface-by-surface**, not a one-night drop.

**Smaller, newly found (2026-07-27) — good filler for a steady-state night:**
- **Design-token drift.** `brand/palette.json` and `docs/design/DESIGN_BRIEF.md` no longer match `tailwind.config.js` after the token additions of 2026-07-26. Reconcile in one direction and say which is canonical.
- **Contrast below WCAG AA.** `otg.text.dim` measures **4.40:1** on `otg.surface` (AA body text needs 4.5:1). Migrate small/secondary copy to the newer `text-otg-text-muted` token and re-measure; this is a sweep across many components, so it needs its own night.
- ~~**Fabricated data in `src/lib/inspiration/templates.ts`** — hardcoded ratings (`4.6`, `4.9`) and `usageCount` (`428`, `189`) are invented numbers rendered as if real. Either derive them or remove the fields; do not ship invented metrics.~~ **✅ RESOLVED 2026-07-28** (https://github.com/pcettina/OutTheGroupchat/pull/157) — `TripTemplate.rating`, `TripTemplate.usageCount`, and `PopularDestination.tripCount` were deleted from the types and from all three render/sort sites (`InspirationGrid.tsx`, `InspirationFilters.tsx`, `handlers.ts`).

---

**Last Updated:** 2026-07-28 (Day 15 marked ✅ COMPLETE, pointer advanced to Day 16, §3 `templates.ts` fabricated-data item resolved) · **Prior:** 2026-07-27 (Arc 2 authored — Days 15–28 added, §1a env blockers refreshed, §3 rewritten) · 2026-06-29 (created, Arc 1)
**Source:** Arc 1 was grounded by a 6-agent research sweep over PRODUCT_VISION, V1_IMPLEMENTATION_PLAN, FUTURE_IMPLEMENTATION, PRODUCTION_ROADMAP, REFACTOR_PLAN, LAUNCH_CHECKLIST + a live-surface audit. Arc 2 is grounded in a direct read of the live tree on 2026-07-27: `prisma/schema.prisma` (no `Message`/`Thread`/`PushSubscription` model exists), `src/app/api/cron/route.ts` (trip-era expiry only), `src/app/api/reports/route.ts` (admin GET exists, no UI, inline `ADMIN_USER_IDS` parse), `src/lib/intent/neighborhoods.ts` (NYC-only re-export), `src/app/auth/signup/page.tsx` (still calls the legacy trip `/api/invitations`), `src/app/privacy/page.tsx` §9 (discloses that purging is not yet implemented), and `src/middleware.ts` (no `/admin` or `/venues` matcher entry).
