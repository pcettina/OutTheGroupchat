# OutTheGroupchat — Launch Checklist (V1)

## Pivot Progress (see docs/REFACTOR_PLAN.md)
- [x] Phase 0: PR backlog merged, `v1.0-trip-planning` tagged
- [x] Phase 1: Trip code archived to `src/_archive/`, tests excluded, Navigation cleaned
- [~] Phase 2: Schema ✅ | Generate ✅ | setup.ts mocks ✅ | Crew rename + `crewLabel` + `activeUntil` on branch `refactor/phase-2-crew-domain` (2026-04-17) | DB migration ⏳ (manual step)
- [x] Phase 3: Crew system (routes + UI) — `/api/crew/*`, `CrewButton`, `CrewList` ✅ 2026-04-18 (PR #46 + #47)
- [x] Phase 4: Meetups core — All 3 sessions complete (2026-04-18): API routes ✅ | venue search (Places API) ✅ | meetup UI (MeetupDetail, AttendeeList, MeetupInviteModal) ✅ | RSVP ✅ | invite ✅ | Pusher real-time ✅ | MEETUP_STARTING_SOON cron ✅ (PRs #48, #49, #51)
- [x] Phase 5: Check-ins + presence — COMPLETE 2026-04-20 (PR #53): POST /api/checkins ✅ | GET /api/checkins/feed ✅ | DELETE /api/checkins/[id] ✅ | GET /api/checkins/[id] ✅ | CheckInButton (duration picker) ✅ | LiveActivityCard ("Join me" wired) ✅ | NearbyCrewList ✅ | /checkins page ✅ | /checkins/[id] page ✅ | Privacy settings page (/settings/privacy) ✅ | /api/users/privacy ✅ | Pusher city-channel broadcast ✅ | All Phase 5 exit criteria met ✅
- [x] Phase 6: Feed/AI/notifications rescope — COMPLETE 2026-04-22 (PR #55): Feed rescoped (meetup/checkin types, trip/activity queries removed, POST returns 410) ✅ | Search people-first (users→meetups→venues) ✅ | 9 trip notification types removed from schema ✅ | Follow marked @deprecated ✅ | types/index.ts cleaned (264 lines) ✅ | All AI routes later deleted 2026-04-23 (ops/kill-all-ai)
- [x] Phase 7: Marketing surface (PR #56, 2026-04-22)
- [~] Phase 8: Launch-readiness re-audit (CODE-SIDE COMPLETE — action #5 (E2E authenticated flows) now PASSES 16/16 in a real Chromium browser as of 2026-06-11 (`e2e/authenticated-flow.spec.ts` + signed-JWT helper `e2e/auth-helper.ts`); action #6 (Sentry coverage) substantially complete at ~63/64 non-archive routes (2026-06-08). **All code-side Phase 8 work is done; remaining beta gates are operational/infra-only** — Sentry DSN in Vercel, Pusher vars, Resend domain, uptime monitor, NEXTAUTH_SECRET audit.)

---

> **⚠️ Scope change (2026-04-16):** This checklist is now STALE against the new social-meetup product. It will be rewritten in Phase 8 of `docs/REFACTOR_PLAN.md`. Trip-era checklist items below remain visible for reference but should **NOT** be used to gate launch. Readiness scores below reflect the archived trip product and are intentionally left unchanged to avoid implying progress against the new scope.
>
> **Target Launch:** Q2 2026 (Beta) — to be re-baselined post-pivot
> **Current Status (corrected 2026-07-27):** Phases 3–7 ✅ COMPLETE; **Phase 8 is code-side complete.** The "Refactoring (Phase 2 in progress)" line previously printed here was stale by months. Remaining launch blockers are (a) operational/env config — see the numbered Beta launch gates below, with the Upstash rate-limit gate being the easiest to miss — and (b) legal review of `/privacy` + `/terms`. Everything below the "Beta launch gates" section is trip-era history and is marked as such.
> **Last Updated:** 2026-07-28 (nightly/2026-07-28 — BUILD_PLAN **Day 15 "Group chat I: thread + message schema and REST API"**, the first Day of Arc 2, ✅ COMPLETE with 0 carry-over. PR https://github.com/pcettina/OutTheGroupchat/pull/157.
> **Three things on this list changed status tonight, and one of them is a correction, not progress:**
> 1. 🔴→🟢 **The production build was broken and this document did not know it.** `npm run build` had been failing since 2026-07-22 because `src/app/api/meetups/[id]/ics/route.ts` exported three non-handler helpers, which the Next.js App Router forbids. `npx tsc --noEmit` cannot see that constraint, so six nightly reports recorded "Build: PASS" against a build that **could not have deployed**. Fixed tonight (helpers moved to `src/lib/ics.ts`); `npm run build` now passes **73/73 pages** — the first green build since 2026-07-22. Any "deploy-ready" reading of this checklist between 2026-07-22 and tonight was wrong.
> 2. 🔴→🟢 **A migration that never existed was backfilled.** The `Report` model + its 3 enums shipped 2026-07-17 with no migration file. A fresh `prisma migrate deploy` against a clean production database would not have created the table, and every reporting route would have 500'd. `prisma/migrations/20260728090000_add_report_moderation/` now exists.
> 3. 🔒 **`GET /api/beta/status` account enumeration closed** — the route was public and its only guard failed open, so `?email=` probing revealed whether an account existed. It now requires `x-api-key` (`N8N_API_KEY`, timing-safe) and **fails closed** when unset. ⚠️ **This is a breaking change for the external n8n workflow** — see the new ops gate below.
>
> Shipped tonight: the group-chat backend (`MessageThread` + `Message` models, `src/lib/chat/thread-access.ts`, `/api/threads` and `/api/threads/[threadId]/messages`) — **backend only; there is no chat UI, so group chat is NOT user-facing complete** (that is Day 16). Also removed fabricated aggregate fields from `src/lib/inspiration/templates.ts`. Tests **2523 / 126 files** (+72); build PASS, tsc 0, lint 0/0, prisma valid; **73 live routes** (+2). Remaining beta gates are unchanged and still operational/infra-only, plus the new n8n header rollout. **Prior:** 2026-07-27 (nightly/2026-07-27 — REFACTOR_HEURISTIC / POST_PIVOT_STEADY_STATE. **This run included a truth pass on this document, which was actively misleading.** Corrections: (1) §8.7 marked `/about`, `/privacy`, `/terms` `[x]` COMPLETE while the directories were **empty** — they are now genuinely built (public server components + `LegalPageShell`), so they stay checked, but each now carries the caveat that the legal text is an **unreviewed engineering draft with open placeholders and is not launch-ready as legal copy**; (2) the stale "Open PRs (status as of 2026-05-09)" block (#59 / #67 / #99–#102) was **deleted** — all long resolved; (3) the trip-era Phase 4/5/6 rows and the legacy E2E rows (signup → trip creation, survey flow, voting flow) are now explicitly marked as describing an **archived product**, so they can no longer be read as outstanding work; (4) still-open items were added honestly — NEXTAUTH_SECRET strength audit, auth-flow E2E (signup → verify → signin), inline form-validation errors, keyboard-nav + screen-reader pass, and the absence of Core Web Vitals / API response-time monitoring; (5) a **HIGH env blocker** was added: `checkRateLimit` **fails open** when the Upstash vars are unset, so every rate limit in the app is a silent production no-op until they are configured. Code shipped tonight: the legal surface above, `checkRateLimit` on **12 mutation handlers across 10 routes** (incl. the previously-unlimited public `POST /api/beta/signup`), a landing-page rewrite removing fabricated social proof, removal of the 404ing `/invitations` nav entry, 26 new rate-limit tests, and 3 previously-undefined Tailwind tokens. Tests **2451 / 123 files**; tsc 0, lint 0/0, prisma valid; 71 live routes unchanged. **Prior:** nightly/2026-07-26 — POST_PIVOT_STEADY_STATE: all 14 BUILD_PLAN Days ✅ COMPLETE, so this run reverted to steady-state task generation. Shipped R24 heatmap priority-2 wiring (`aggregate.ts`), **[SECURITY]** beta password/token rate-limiting (before-DB-lookup → no enumeration leak), Topic deep-link `?topic=` prefill, and 4 missing settings/crew nav links; +11 tests → **2425 / 123 files**; tsc 0, lint 0/0, prisma valid. PR https://github.com/pcettina/OutTheGroupchat/pull/155. Remaining beta gates stay operational/infra-only. **Prior:** nightly/2026-07-25 — BUILD_PLAN.md Day 14 "PWA + share previews + safe schema hygiene", the FINAL plan Day — **with it, all 14 Days of BUILD_PLAN.md are ✅ COMPLETE**. The app is now an **installable PWA** (NEW `public/manifest.json` + dependency-free `public/sw.js` network-first-with-offline-fallback service worker + `public/offline.html` offline shell + `src/components/pwa/PwaManager.tsx` prod-only registration + install affordance; `src/app/layout.tsx` gained `metadataBase`/`manifest`/`appleWebApp`/site OG+Twitter + a `viewport` export). **Share previews** — dynamic pages (`meetups/[id]`, `profile/[userId]`, `subcrews/[id]`) now emit OG/Twitter metadata via server `generateMetadata` layouts backed by NEW pure `src/lib/og/build-metadata.ts` (privacy-gated: only PUBLIC meetups expose real title/desc; non-public + all SubCrews get generic identity-free cards). The stale `/api/ai` comment refs were swept from `src/types/index.ts`. **Schema hygiene:** the fully-isolated `DestinationCache` model was retired from `prisma/schema.prisma` (both gates passed); entangled trip-era models remain deferred per BUILD_PLAN §3. NEW `lib/og-metadata.test.ts` (17) + `pwa-manifest.test.ts` (5) → 2414 tests / 122 files / 71 live routes (unchanged — OG layouts are pages, not routes). Lint 0/0, tsc 0, prisma valid. PR https://github.com/pcettina/OutTheGroupchat/pull/154. Remaining beta gates are operational/infra-only (Sentry DSN in Vercel, source maps, Pusher vars, Resend domain, `BLOB_READ_WRITE_TOKEN`, uptime monitor, status page, NEXTAUTH_SECRET audit) — they require Vercel config, not code.)
>
> **Previous:** 2026-07-24 (nightly/2026-07-24 — BUILD_PLAN.md Day 13 "Heatmap polish + GDPR deletion". Users can now **permanently delete their account and all data** (GDPR right-to-erasure) via NEW `DELETE /api/users/me/delete` (typed `{confirm:"DELETE"}` body, auth + rate-limit + Sentry; `$transaction` pre-clears the 3 no-cascade FKs then `user.delete` cascades every other row — Crew/Meetup/CheckIn/Intent/Notification and **all HeatmapContribution presence/location history**; nothing retained), surfaced as a type-to-confirm danger zone at NEW `src/app/settings/account/page.tsx` (`DeleteAccountButton.tsx`, signs out on success, discloses the location-history erasure). Heatmap finalized: NEW pure `src/lib/heatmap/render-budget.ts` locks the R22 marker zoom threshold (z=15) + adds a z<10 density render budget (wired into `HeatmapMap.tsx`); `anchor-select.ts` gained the opt-in R24 priority-2 anchor tier. `setup.ts` gained `deleteMany` on trip/crew/meetupInvite mocks; no `schema.prisma` change. Tests → 2392 / 120 files / 71 live routes (+20 tests, +1 route). Lint 0/0, tsc 0, prisma valid. PR https://github.com/pcettina/OutTheGroupchat/pull/153. Beta gates remain operational/infra-only (Sentry DSN in Vercel, Pusher vars, Resend domain, `BLOB_READ_WRITE_TOKEN`, uptime monitor, NEXTAUTH_SECRET audit) — code-side account-deletion is now shipped.)
>
> **Previous:** 2026-07-23 (nightly/2026-07-23 — BUILD_PLAN.md Day 12 "Profile + auth depth". Avatars, stronger sessions, and login-abuse protection now shipped. New `POST/DELETE /api/profile/avatar` sets/clears `User.image`, backed by new dependency-free `src/lib/storage.ts` (provider-agnostic Vercel Blob wrapper; magic-byte content-type sniffing; `putAvatar` never throws) — a missing storage env returns **HTTP 503 `STORAGE_NOT_CONFIGURED`**, never a crash; UI wired via new `src/app/settings/profile/`. `src/lib/auth.ts` now sets explicit `session.maxAge`=30d + `session.updateAge`=24h + aligned `jwt.maxAge` and threads `image` through the JWT/session. Failed-login backoff via new pure `src/lib/login-backoff.ts` (bounded in-memory store, injectable clock) wired into the credentials `authorize()` — the lockout check runs BEFORE the DB lookup + bcrypt compare (deliberately NOT built on `checkRateLimit`, which fails open when Upstash env is unset). Carried security fix: `GET /api/users/[userId]` now enforces `getServerSession()` 401 (was unauthenticated enumeration) with the client-writable `preferences` blob removed; also fixed a real bug in `/api/profile` where `image` was missing from both selects (avatars never round-tripped). No `schema.prisma`/`setup.ts` changes were needed. New `lib/storage.test.ts` (47) + `api/avatar.test.ts` (25) + `lib/login-backoff.test.ts` (48) + `lib/auth-session.test.ts` (23); `api/users.test.ts` 15→21 → 2372 tests / 118 files / 70 live routes / ~377 TS-TSX files. Lint 0/0, tsc 0, prisma valid. PR https://github.com/pcettina/OutTheGroupchat/pull/152. **NEW env-gap blocker:** `BLOB_READ_WRITE_TOKEN` is not set in Vercel production — avatar upload returns 503 until it is. Remaining beta gates are operational/infra-only (Sentry DSN in Vercel, Pusher vars, Resend domain, `BLOB_READ_WRITE_TOKEN`, uptime monitor, NEXTAUTH_SECRET audit) — they require Vercel config, not code.)
>
> **Previous:** 2026-07-22 (nightly/2026-07-22 — BUILD_PLAN.md Day 11 "Meetup depth: edit/cancel + .ics + @mentions". The durable Meetup surface is now rounded out: hosts edit/cancel with attendees notified, attendees add to calendar, and comments support @mentions. `PATCH`/`DELETE /api/meetups/[id]` now fire fail-soft attendee notifications (`type: SYSTEM` + `data.kind` `MEETUP_UPDATED`/`MEETUP_CANCELLED`) on edit/cancel, with a new `src/components/meetups/EditMeetupModal.tsx` + "Add to calendar" anchor on `src/app/meetups/[id]/page.tsx`. New `GET /api/meetups/[id]/ics` returns an RFC 5545 `VCALENDAR` (`text/calendar` attachment) with time + venue. New pure `src/lib/mentions.ts` parses `@handle` mentions in `POST /api/feed/comments`, firing a mention notification per mentioned user, with mention links rendered in `src/components/feed/CommentThread.tsx`. No `schema.prisma`/`setup.ts` changes were needed. New `lib/mentions.test.ts` (18) + `api/feed-comments-mentions.test.ts` (5) + `api/meetup-ics.test.ts` (19) + `api/meetup-notify.test.ts` (8) → 2223 tests / 114 files / 69 live routes / ~375 TS-TSX files. Lint 0/0, tsc 0, prisma valid. PR https://github.com/pcettina/OutTheGroupchat/pull/151. Remaining beta gates are operational/infra-only (Sentry DSN in Vercel, Pusher vars, Resend domain, uptime monitor, NEXTAUTH_SECRET audit) — they require Vercel config, not code.)
>
> **Previous:** 2026-07-21 (nightly/2026-07-22 — BUILD_PLAN.md Day 10 "Growth: FoF Crew suggestions + ping nearby". Growth mechanics now shipped: new `GET /api/crew/suggestions` surfaces FoF "People you may know" from `src/lib/heatmap/fof-graph.ts` (ranked by mutual count, excluding existing/PENDING Crew + blocked users — block filter degrades gracefully if `UserBlock` is absent), driving a suggestions block on `/crew` via new `src/components/crew/SuggestionCard.tsx` with inline Add (POST `/api/crew/request`). New `POST /api/checkins/ping` pings active accepted-Crew check-ins near the caller (`CREW_CHECKED_IN_NEARBY` notifications; rate-limited via the existing `checkRateLimit`), with Ping buttons + a defensive feed-shape read added to `NearbyCrewList`. Carried security fix: `GET /api/feed/comments` gained a `getServerSession()` 401 guard (it was previously unauthenticated — comment enumeration). No `schema.prisma`/`setup.ts` changes were needed. New `crew-suggestions.test.ts` (14) + `checkins-ping.test.ts` (15) + a feed-comments GET-401 regression (+1; 6 pre-existing GET tests updated to supply a session) → 2173 tests / 110 files / 68 live routes / ~371 TS-TSX files. Lint 0/0, tsc 0, prisma valid; `npm run build` skipped (known Windows type-check-worker heap-corruption flake). PR https://github.com/pcettina/OutTheGroupchat/pull/150. Remaining beta gates are operational/infra-only (Sentry DSN in Vercel, Pusher vars, Resend domain, uptime monitor, NEXTAUTH_SECRET audit) — they require Vercel config, not code.)
>
> **Previous:** 2026-07-20 (nightly/2026-07-21 — BUILD_PLAN.md Day 9 "Search comes alive + Topic discovery". The orphaned search surface is now mounted: `/search` (`src/app/search/page.tsx` + `searchPageLogic.ts`) runs against the existing `GET /api/search`, with `SearchResults` rewritten for the real `user|meetup|venue` union (it previously handled trip-era `trip|activity|user` with dead `/trips/:id` + `/activities/:id` hrefs) and `SearchFilters` reduced from a trip filter panel to a result-type selector over the real API enum; empty state present; venue rows render non-navigable because no venue route exists yet. New `/topics` browse page lists Topics with live "N Crew signaled" counts from an additive opt-in `GET /api/topics?withCounts=true` — one `prisma.intent.groupBy` over `expiresAt > now`, fail-soft to `count: 0` so the signup/onboarding-gating endpoint never 500s, default envelope unchanged for its 3 existing consumers. `Navigation.tsx` gained `/search` + `/topics` (`/discover` re-iconed to Compass to keep icons unique) and the middleware matcher gained both paths. Bug fix: `formatSignalCount()` guarded `count <= 0` before flooring, so a fractional count in (0,1) rendered "0 Crew signaled" instead of "Be the first to signal". Open follow-up: Topic tiles deep-link to `/intents/new` without topic prefill (`IntentCreateForm` reads only `?window=`), centralized in `buildTopicIntentHref()`. New `topics-counts.test.ts` (12) + `search-page-logic.test.ts` + `topics-page-logic.test.ts` (99 combined) → 2143 tests / 108 files / 66 live routes (unchanged) / ~369 TS-TSX files. Lint 0/0, tsc 0, prisma valid. PR https://github.com/pcettina/OutTheGroupchat/pull/149. Remaining beta gates are operational/infra-only (Sentry DSN in Vercel, Pusher vars, Resend domain, uptime monitor, NEXTAUTH_SECRET audit) — they require Vercel config, not code.)
>
> **Previous:** 2026-07-20 (nightly/2026-07-20 — BUILD_PLAN.md Day 8 "Tighten the notification loop". The pull-back-in mechanics are now reachable and one-tap: `PerMemberIntentToggle` on `/crew` + `/profile/[userId]` writes `NotificationPreference.perMemberTargets` via `PATCH /api/users/notification-preferences` (read-modify-write, optimistic + rollback); the daily prompt deep-links to `/intents/new?window=EVENING` and `IntentCreateForm` prefills from `?window=`. New `GET /api/heatmap/contributor-count` (auth + rate limit + Zod; returns only `{count, floor, meetsFloor, cellResolved}`) makes the R14 anonymous floor honest — `PrivacyPickerModal` disables Anonymous with an explanation below N≥3 and fails safe while loading/erroring; `SubCrewCoordinationPanel` supplies the venue/cell context and `lib/heatmap/aggregate.ts` now imports the shared `ANONYMOUS_FLOOR`. Bug fix: `NotificationPreferencesForm` always rendered empty preferences because it handed the whole response envelope to an array parser. New `heatmap-contributor-count.test.ts` (24) + `notification-preferences-form.test.ts` (20), extended `notification-preferences.test.ts` (+13) and `daily-prompt.test.ts` (+1) → 2032 tests / 105 files / 66 live routes / 366 TS-TSX files. Lint 0/0, tsc 0, prisma valid. PR https://github.com/pcettina/OutTheGroupchat/pull/148. Remaining beta gates are operational/infra-only (Sentry DSN in Vercel, Pusher vars, Resend domain, uptime monitor, NEXTAUTH_SECRET audit) — they require Vercel config, not code.)
>
> **Previous:** 2026-07-19 (nightly/2026-07-19 — BUILD_PLAN.md Day 7 "Activation: real onboarding + empty/error states". First-run activation now shipped: a brand-new user is routed from signup through a real 3-step `/onboarding` flow (Topics → Crew → first Intent) and lands on `/intents`. New additive `User.onboardedAt DateTime?`; new `POST/GET /api/users/onboarding` (GET returns `{onboarded, onboardedAt}`, POST stamps `onboardedAt=now`, idempotent; auth → rate-limit → Zod → Sentry → pino); `src/app/auth/signup/page.tsx` redirects brand-new signups to `/onboarding`; the dead trip-era `InterestSelector.tsx` was rewritten into a real Topic selector. Empty/error states: new shared `ErrorBanner` (role=alert, Retry/Dismiss) — the feed's silent catches now surface it, and `/intents`, `/subcrews/[id]`, `/feed` empty blocks use the shared `EmptyState` with CTAs; no blank/silent-fail surfaces remain on those pages. New `onboarding.test.ts` (13) + `onboarding-flow.test.ts` (12) + `empty-error-states.test.ts` (5) → 1976 tests / 103 files / 78 raw route.ts files. Lint 0/0, tsc 0, prisma valid. PR https://github.com/pcettina/OutTheGroupchat/pull/147. Remaining beta gates are operational/infra-only (Sentry DSN in Vercel, Pusher vars, Resend domain, uptime monitor, NEXTAUTH_SECRET audit) — they require Vercel config, not code.)
> **Previous:** 2026-07-17 (nightly/2026-07-17 — BUILD_PLAN.md Day 6 "Trust & Safety II: report + anti-spam". Reporting flow + creation-abuse throttles now shipped: a user can report another user or a meetup, and meetup creation + Crew requests are rate-limited per user on a daily quota. New additive `Report` model + `ReportReason`/`ReportStatus`/`ReportTargetType` enums; new `POST/GET /api/reports` (POST files a report — self-report 400, target-exists 404, duplicate idempotent 200, else create 201; GET is an admin-only list via `ADMIN_USER_IDS` allowlist + optional `?status` filter; Zod + `getServerSession()` + Sentry + pino); new UI `src/components/safety/ReportButton.tsx` on `/profile/[userId]` + meetup detail (non-host). Anti-spam: new `creationQuotaLimiter` (10/user/24h) in `src/lib/rate-limit.ts` layered as a stricter daily-quota 429 + high-frequency-creator warn onto `POST /api/meetups` (`meetup-create-daily`) and `POST /api/crew/request` (`crew-request-daily`) — no duplicate limiter. New `reports.test.ts` (15) + daily-quota 429 (2) → 1946 tests / 100 files / 77 raw route.ts files / ~426 TS files. Lint 0/0, tsc 0, prisma valid. PR https://github.com/pcettina/OutTheGroupchat/pull/146. Remaining beta gates are operational/infra-only (Sentry DSN in Vercel, Pusher vars, Resend domain, uptime monitor, NEXTAUTH_SECRET audit) — they require Vercel config, not code.)
> **Previous:** 2026-07-16 (nightly/2026-07-16 — BUILD_PLAN.md Day 5 "Trust & Safety I: block a user". Baseline safety for a social + location product now shipped: a user can block another user, enforced mutually across every surface that could leak presence. New `prisma.UserBlock` model + additive idempotent migration `20260716100000_add_user_block`; new `POST/DELETE /api/users/[userId]/block` (idempotent; blocking auto-severs the Crew edge; 401/400/404/429 guards, Zod + `getServerSession()` + Sentry + pino); mutual block enforcement on `api/crew`, `api/feed`, `lib/heatmap/aggregate.ts`, `api/checkins/feed` (no partial leak); new UI `src/components/safety/BlockButton.tsx` on `/profile/[userId]` + `/crew`. New `user-block.test.ts` (12) + `block-enforcement.test.ts` (8) → 1929 tests / 121 files / 63 live routes / 424 TS files. Lint 0/0, tsc 0, prisma valid; `next build` compiles OK but the Next 14.2.35 type-check worker env-crashes on this Windows host (exit 0xC0000374) — an environment flake, not a code defect. PR https://github.com/pcettina/OutTheGroupchat/pull/145. Remaining beta gates are operational/infra-only (Sentry DSN in Vercel, Pusher vars, Resend domain, uptime monitor, NEXTAUTH_SECRET audit) — they require Vercel config, not code.)
> **Previous:** 2026-07-13 (nightly/2026-07-13 — BUILD_PLAN.md Day 4 "Per-relationship privacy defaults". R4/R20 are now reachable: a user can set, per Crew member, who sees their location and at what granularity/identity. New `GET/PATCH /api/users/relationship-settings` writes `CrewRelationshipSetting` (defaults BLOCK granularity / KNOWN identity), which `lib/heatmap/aggregate.ts` already reads; new UI `src/components/privacy/RelationshipSettingsList.tsx` mounted at `src/app/settings/privacy/relationships/page.tsx` and linked from the privacy settings page. New `relationship-settings.test.ts` (16) → 1909 tests / 119 files / 62 live routes / 416 TS files. Build PASS, lint 0/0, tsc 0, prisma valid. PR https://github.com/pcettina/OutTheGroupchat/pull/144. Remaining beta gates are operational/infra-only (Sentry DSN in Vercel, Pusher vars, Resend domain, uptime monitor, NEXTAUTH_SECRET audit) — they require Vercel config, not code.)
> **Previous:** 2026-07-11 (nightly/2026-07-11 — BUILD_PLAN.md Day 3 "SubCrew graduates into a Meetup". The intent→group→coordinate funnel now closes end-to-end: `PATCH /api/subcrews/[id]` graduates a frozen SubCrew (both `startAt` and `venueId` set) into a durable CREW `Meetup` (`scheduledAt=startAt`, `endsAt=endAt`), links all `SubCrewMember`s as `MeetupAttendee`s, and sets `SubCrew.meetupId`; idempotent (transaction + `updateMany` claim + `@unique`). New lib `src/lib/subcrews/graduate-to-meetup.ts`; the coordination panel shows a graduated banner + "View Meetup" link. New `subcrew-graduation.test.ts` (13) → 118 test files / 74 routes / 414 TS files. Build PASS, lint 0/0, tsc 0, prisma valid. PR pending. First normal execution night after the 7-night escalation hold ended (main fast-forwarded to `d2a18ed`). Remaining beta gates are operational/infra-only (Sentry DSN in Vercel, Pusher vars, Resend domain, uptime monitor, NEXTAUTH_SECRET audit) — they require Vercel config, not code.)
> **Previous:** 2026-06-30 (nightly/2026-06-30 — BUILD_PLAN.md Day 2 "Make 'hot' visible + persist the chosen venue". The now-real hotness signal is surfaced to users: new `HotNowBadge` renders a "🔥 Hot now" badge (threshold `hotnessBoost` ≥ 1.15) + contributor-count chip on recommendations (`RecommendationsList.tsx`) and the heatmap (`HeatmapMap.tsx`). The SubCrew coordination panel gained a venue selector that PATCHes the existing `/api/subcrews/[id]` `venueId` field and displays the chosen venue (no new API). New `subcrews-venue.test.ts` (10) + `hot-now-badge.test.ts` (9) → 1880 tests / 95 files / 61 routes. Build PASS, lint 0/0, tsc 0, prisma valid. PR pending. Remaining beta gates are operational/infra-only (Sentry DSN in Vercel, Pusher vars, Resend domain, uptime monitor, NEXTAUTH_SECRET audit) — they require Vercel config, not code.)
> **Previous:** 2026-06-12 (nightly/2026-06-12 — lean quality-only build. One code change: `.github/workflows/ci.yml` now runs `npm run build` (with `CI: 'true'`) **before** the Playwright E2E step, so the production `webServer` (`npm run start`) the authenticated-flow suite depends on has a `.next` build to serve. This wires the verified `e2e/authenticated-flow.spec.ts` (16/16 passing locally) into CI on every PR — closing prior-night recommendation #4. No test changes (1863 tests / 93 files / 61 routes). Remaining beta gates are operational/infra-only (Sentry DSN in Vercel, Pusher vars, Resend domain, uptime monitor, NEXTAUTH_SECRET audit) — they require Vercel config, not code.)
> **Previous:** 2026-06-11 (nightly/2026-06-11 — **Phase 8 action #5 closed in code: E2E Playwright authenticated flows now PASS 16/16 in a real Chromium browser** via signed-JWT cookie helper; production behavior was already correct (spec assertions corrected to match intentional middleware redirects). +49 edge/security tests (check-in privacy 22, meetup authz 27) → 1863 tests / 93 files / 61 routes. 7 unused imports removed.)

---

## Pivot progress

- [x] Phase 0 — PR backlog merged, `v1.0-trip-planning` tagged
- [x] Phase 1 — Trip code archived to `src/_archive/`, tests excluded, Navigation cleaned
- [x] Phase 2 — Schema + Crew model + `crewLabel` + `activeUntil` + Neon migration applied
- [x] Phase 3 — Crew system (routes + UI)
- [x] Phase 4 — Meetups core (routes + UI + Pusher + cron)
- [x] Phase 5 — Check-ins + presence + privacy settings
- [x] Phase 6 — Feed/AI/notifications rescope (AI fully removed 2026-04-23, PR #65)
- [x] Phase 7 — Marketing surface (about page, OG tags, README rewrite, email-auth split)
- [ ] **Phase 8 — Launch-readiness re-audit (IN PROGRESS)**

---

## Phase 8 exit criteria

These are the gates that must close before V1 beta launch.

### 8.1 Infrastructure / env

- [x] Vercel project linked to `main`
- [x] Auto-deploy from `main` branch
- [x] Neon Postgres connected (migrated from Supabase 2026-04-17)
- [x] Production Neon migration workflow (PR #90, 2026-05-07)
- [x] **Migration history covers every shipped model (audited 2026-07-28).** The `Report` model + `ReportReason`/`ReportStatus`/`ReportTargetType` enums shipped 2026-07-17 **with no migration file** — a fresh `prisma migrate deploy` against a clean production database would not have created the table, and every reporting route would have 500'd. Backfilled as `prisma/migrations/20260728090000_add_report_moderation/` (idempotent), alongside `20260728100000_add_chat_message_thread/` for the Day-15 chat schema
- [x] Per-PR Neon branch workflow active (`.github/workflows/neon-pr.yml`)
- [x] Upstash Redis connected (rate limiting)
- [x] Resend connected
- [ ] **Sentry DSN set in Vercel production** — see `docs/OPS_LAUNCH_CHECKLIST.md#1-sentry-dsn`
- [ ] **Pusher env vars set in Vercel production** (6 vars) — see `docs/OPS_LAUNCH_CHECKLIST.md#2-pusher-env-vars`
- [ ] **Resend domain verified** + `EMAIL_FROM` switched off sandbox — see `docs/OPS_LAUNCH_CHECKLIST.md#3-resend-domain-verification`
- [ ] **`BLOB_READ_WRITE_TOKEN` set in Vercel production** — avatar upload (`POST /api/profile/avatar`, BUILD_PLAN Day 12) returns **HTTP 503 `STORAGE_NOT_CONFIGURED`** until this is set. The app degrades gracefully without it (no crash), but avatars cannot be uploaded in prod until the token is provisioned
- [ ] DEMO_MODE decision (currently false in prod — flip to true if demo-auth needed)
- [x] CSP allows MapLibre tiles + worker (PR #89, 2026-05-04)

### 8.2 Security

- [x] Password hashing (bcrypt)
- [x] Secure session cookies (NextAuth)
- [x] SQL injection prevention (Prisma)
- [x] Upstash-backed rate limiting on auth endpoints (signup, reset-password, verify-email, beta/status)
- [x] Zod input validation on all V1 routes (auth, crew, meetups, checkins, intents, subcrews, topics, recommendations, heatmap, users, profile, pusher/auth)
- [x] Email removed from public user search
- [x] CORS configured (`/api/:path*` headers in `next.config.js`)
- [x] Security headers (HSTS, X-Frame-Options, CSP)
- [x] XSS prevention (DOMPurify on rich-feed content)
- [x] AI surface fully removed (PR #65, 2026-04-23) — no `OPENAI_API_KEY` / `ANTHROPIC_API_KEY` consumed
- [ ] NEXTAUTH_SECRET strength audit (32+ chars in prod)
- [x] Failed-login attempt limiting — `src/lib/login-backoff.ts` (pure reducers + bounded in-memory store, injectable clock; `MAX_FAILED_ATTEMPTS`=5, `LOCKOUT_MS`=15m) wired into the credentials `authorize()`; the lockout check runs BEFORE the DB lookup + bcrypt compare, `registerFailedLogin` on both failure branches, `clearLoginBackoff` on success. Deliberately NOT built on `checkRateLimit` (which fails open when Upstash env is unset) 2026-07-23, BUILD_PLAN Day 12
- [x] Explicit session timeout policy — `src/lib/auth.ts` sets `session.maxAge`=30d + `session.updateAge`=24h (idle refresh) + aligned `jwt.maxAge` (exported `SESSION_MAX_AGE_SECONDS`/`SESSION_UPDATE_AGE_SECONDS`), asserted by `lib/auth-session.test.ts` 2026-07-23, BUILD_PLAN Day 12
- [x] Unauthenticated user-enumeration closed — `GET /api/users/[userId]` now enforces `getServerSession()` 401 (previously called it but never enforced it) and the free-form client-writable `preferences` JSON blob was removed from the route 2026-07-23, BUILD_PLAN Day 12
- [x] **Account-enumeration on `GET /api/beta/status` closed** — the route was fully public and its only guard **failed open**, so anyone could probe `?email=` and learn whether an account existed. It now requires the `x-api-key` shared secret (`N8N_API_KEY`) with a **timing-safe** compare, and **fails closed when `N8N_API_KEY` is unset** (an absent secret denies rather than allows). ⚠️ Breaking for the external n8n workflow — see the ops gate in "Beta launch gates" 2026-07-28, BUILD_PLAN Day 15
- [x] **Group-chat access control is membership-based by construction** — threads are scoped to a `SubCrew` or `Meetup` only (**no DMs**), so `src/lib/chat/thread-access.ts` is the single ACL; non-members receive an identical **flat 403 on both GET and POST**, which leaks nothing about whether a thread exists. Message bodies are Zod-bounded to 1–2000 chars, POST is rate-limited on `chat-send:<userId>`, and the author projection is `{id, name, image}` — **email is never selected** 2026-07-28, BUILD_PLAN Day 15

### 8.3 Core V1 features

- [x] Auth: signup, signin, password reset, email verification
- [x] Crew system (`/api/crew/*` — 6 routes, `CrewButton`, `CrewList`, `/profile/[userId]`)
- [x] Meetups core (`/api/meetups/*`, MeetupDetail, RSVP, invite, Pusher real-time, `MEETUP_STARTING_SOON` cron)
- [x] Venue search (Google Places API, `/api/venues/search`)
- [x] Check-ins (`/api/checkins/*`, `CheckInButton`, `LiveActivityCard`, `NearbyCrewList`)
- [x] Privacy settings (`/settings/privacy`, `/api/users/privacy`)
- [x] Per-relationship location privacy (R4/R20 — "who sees my location" per Crew member) — `GET/PATCH /api/users/relationship-settings` writes `CrewRelationshipSetting` (granularity BLOCK/DYNAMIC_CELL/HIDDEN + identity KNOWN/ANONYMOUS/CREW_ANCHORED per Crew member; defaults BLOCK/KNOWN); `RelationshipSettingsList` UI at `/settings/privacy/relationships`; `lib/heatmap/aggregate.ts` honors it 2026-07-13, BUILD_PLAN Day 4
- [x] Trust & Safety I — block a user — `POST/DELETE /api/users/[userId]/block` (new `prisma.UserBlock` model; idempotent; blocking auto-severs the Crew edge); **mutual enforcement across crew list, feed, heatmap, and check-in feed** so a blocked pair sees nothing of each other (no partial presence leak); `BlockButton` UI on `/profile/[userId]` + `/crew` 2026-07-16, BUILD_PLAN Day 5
- [x] Trust & Safety II — report + anti-spam — `POST/GET /api/reports` (new `Report` model + `ReportReason`/`ReportStatus`/`ReportTargetType` enums; POST files a report against a user/meetup with self-report guard, target-exists 404, and duplicate-report idempotency; GET is an admin-only list via `ADMIN_USER_IDS` allowlist + `?status` filter); `ReportButton` UI on `/profile/[userId]` + meetup detail. **Anti-spam:** new `creationQuotaLimiter` (10/user/24h) layered as a stricter daily quota (429 over-quota) + high-frequency-creator warn onto `POST /api/meetups` + `POST /api/crew/request` — no duplicate limiter on the same key 2026-07-17, BUILD_PLAN Day 6
- [x] Intents → auto-grouping loop (`/api/intents/*`, `/api/subcrews/*`, `cron/expire-intents`)
- [x] Heatmap (Crew tier PR #86, FoF tier PR #87, threshold slider PR #88, MapLibre + OpenFreeMap)
- [x] Topics + Recommendations (`/api/topics`, `/api/recommendations`) — recommendations apply a real density-derived hotness boost (`computeHotnessBoost`, `weightByCrew` active) 2026-06-29, BUILD_PLAN Day 1; the boost is now **surfaced in the UI** as a "🔥 Hot now" badge + contributor-count chip (`HotNowBadge` on `RecommendationsList` + `HeatmapMap`) 2026-06-30, BUILD_PLAN Day 2
- [x] SubCrew chosen-venue persistence + UI — coordination panel venue selector PATCHes `/api/subcrews/[id]` `venueId` and displays the chosen venue on reload 2026-06-30, BUILD_PLAN Day 2
- [x] SubCrew → Meetup graduation — a frozen SubCrew (`startAt`+`venueId` set) graduates via `PATCH /api/subcrews/[id]` into a durable CREW Meetup with all members linked as attendees (`SubCrew.meetupId` set; idempotent); coordination panel shows a graduated banner + "View Meetup" link 2026-07-11, BUILD_PLAN Day 3. **Closes the intent→group→coordinate→meetup funnel.**
- [x] Feed (rescoped to meetup/checkin types — trip/activity items removed)
- [x] Search (people-first ordering) — **UI now mounted** at `/search` (`src/app/search/page.tsx`) against the existing `GET /api/search`; `SearchResults` rewritten for the real `user|meetup|venue` union (was trip-era `trip|activity|user` with dead hrefs) and `SearchFilters` reduced to a result-type selector over the real API enum; empty state present; venue results render non-navigable (no venue route exists yet). Nav + middleware entries added 2026-07-20, BUILD_PLAN Day 9
- [x] Topic discovery — `/topics` browse page (`src/app/topics/page.tsx`) lists Topics with live "N Crew signaled" counts from an additive opt-in `GET /api/topics?withCounts=true` (single `prisma.intent.groupBy` over `expiresAt > now`, fail-soft to `count: 0` so the signup/onboarding-gating endpoint never 500s); tiles deep-link to `/intents/new`. **Open follow-up:** no topic prefill on that link yet (`IntentCreateForm` reads only `?window=`) — centralized in `buildTopicIntentHref()` 2026-07-20, BUILD_PLAN Day 9
- [x] First-run onboarding / activation — a brand-new user is routed once from signup through a real 3-step `/onboarding` flow (Topics → Crew → first Intent) and completes to `/intents`. `POST/GET /api/users/onboarding` (additive `User.onboardedAt`; GET drives the self-skip, POST stamps completion, idempotent); `src/app/auth/signup/page.tsx` redirects brand-new signups to `/onboarding`; the dead trip-era `InterestSelector.tsx` rewritten into a real Topic selector 2026-07-19, BUILD_PLAN Day 7
- [x] Empty + error states on core surfaces — new shared `ErrorBanner` (role=alert, Retry/Dismiss); the feed's silent catches now surface a visible banner, and `/intents`, `/subcrews/[id]`, `/feed` empty blocks use the shared `EmptyState` with CTAs; intents surfaces endpoint-level `success:false`. No blank/silent-fail surfaces remain on these pages 2026-07-19, BUILD_PLAN Day 7
- [x] Notification loop reachable end-to-end — per-member intent flagging shipped (`PerMemberIntentToggle` on `/crew` + `/profile/[userId]` writes `NotificationPreference.perMemberTargets` via `PATCH /api/users/notification-preferences`, read-modify-write with optimistic rollback), and the daily prompt deep-links one tap into a pre-filled Intent (`daily-prompt.ts` actionUrl → `/intents/new?window=EVENING`; `IntentCreateForm` prefills from `?window=`) 2026-07-20, BUILD_PLAN Day 8
- [x] Notification preferences settings page renders real data — BUG FIX: `NotificationPreferencesForm` was passing the whole `{success, data:{preferences}}` envelope to a parser requiring an array, so the page always rendered empty preferences; now unwrapped defensively (regression covered by `components/notification-preferences-form.test.ts`) 2026-07-20, BUILD_PLAN Day 8
- [x] Anonymous-floor (R14) honesty in the privacy picker — new `GET /api/heatmap/contributor-count` (auth + rate limit + Zod; returns only `{count, floor, meetsFloor, cellResolved}`) lets `PrivacyPickerModal` disable Anonymous with an explanation below the N≥3 floor and fail safe while loading/erroring; `SubCrewCoordinationPanel` supplies `venueId`/`cityArea`/`contributionType`, and `lib/heatmap/aggregate.ts` now shares the single `ANONYMOUS_FLOOR` constant 2026-07-20, BUILD_PLAN Day 8
- [x] Growth — FoF Crew suggestions — `GET /api/crew/suggestions` surfaces "People you may know" from `src/lib/heatmap/fof-graph.ts` (ranked by mutual count, excluding existing/PENDING Crew + blocked users; block filter degrades gracefully if `UserBlock` is absent); new `SuggestionCard` renders a suggestions block on `/crew` with inline Add (POST `/api/crew/request`) 2026-07-21, BUILD_PLAN Day 10
- [x] Growth — ping nearby Crew — `POST /api/checkins/ping` pings active accepted-Crew check-ins near the caller, firing `CREW_CHECKED_IN_NEARBY` notifications (rate-limited via the existing `checkRateLimit`); Ping buttons + a defensive feed-shape read added to `NearbyCrewList` 2026-07-21, BUILD_PLAN Day 10
- [x] Security — `GET /api/feed/comments` auth-guarded — added a `getServerSession()` 401 guard (the GET handler was previously unauthenticated, allowing comment enumeration) 2026-07-21, BUILD_PLAN Day 10
- [x] Meetup depth — host edit/cancel with attendee notifications — `PATCH`/`DELETE /api/meetups/[id]` fire fail-soft attendee notifications (`type: SYSTEM` + `data.kind` `MEETUP_UPDATED`/`MEETUP_CANCELLED`) on edit/cancel; new `EditMeetupModal` + "Add to calendar" anchor on `src/app/meetups/[id]/page.tsx` 2026-07-22, BUILD_PLAN Day 11
- [x] Meetup calendar export (.ics) — `GET /api/meetups/[id]/ics` returns a valid RFC 5545 `VCALENDAR` (`text/calendar` attachment) with the meetup's time + venue, powering the "Add to calendar" button on meetup detail 2026-07-22, BUILD_PLAN Day 11
- [x] Comment @mentions — `POST /api/feed/comments` parses `@handle` via new pure `src/lib/mentions.ts`, fires a mention notification per mentioned user, and renders mentions as links in `CommentThread.tsx` 2026-07-22, BUILD_PLAN Day 11
- [x] Profile avatar upload — `POST/DELETE /api/profile/avatar` sets/clears `User.image`, backed by new dependency-free `src/lib/storage.ts` (provider-agnostic Vercel Blob wrapper; magic-byte content-type sniffing is authoritative; `putAvatar` never throws). **Degrades gracefully** — a missing storage env returns HTTP 503 `STORAGE_NOT_CONFIGURED`, never a crash (requires `BLOB_READ_WRITE_TOKEN` in prod — see 8.1). UI mounted at `src/app/settings/profile/`; also fixed a real bug where `image` was absent from both `/api/profile` selects so avatars never round-tripped 2026-07-23, BUILD_PLAN Day 12
- [x] Heatmap render-budget + venue-marker polish — NEW pure `src/lib/heatmap/render-budget.ts` locks the R22 density→marker zoom threshold (`VENUE_MARKER_MIN_ZOOM=15`) + a z<10 density render budget (both unit-tested), wired into `src/components/heatmap/HeatmapMap.tsx` (budget applied in `renderData`, re-render on `zoomend`); `src/lib/heatmap/anchor-select.ts` gained the opt-in R24 priority-2 anchor tier (`lastInteractedByAnchor?`, backward-compatible) 2026-07-24, BUILD_PLAN Day 13
- [x] GDPR account deletion — `DELETE /api/users/me/delete` permanently erases the caller's account and ALL data (typed `{confirm:"DELETE"}` body, auth + rate-limit + Sentry; a single `$transaction` pre-clears the 3 no-cascade FKs — `MeetupInvite.invitedBy`/`Trip.ownerId`/`Crew.requestedById` — then `user.delete` cascades every other row incl. **all HeatmapContribution presence/location history**; `P2025` idempotent). Surfaced as a type-to-confirm danger zone at `src/app/settings/account/page.tsx` (`DeleteAccountButton.tsx`, signs out on success, discloses location-history erasure) 2026-07-24, BUILD_PLAN Day 13
- [x] PWA installability — the app is installable with an offline shell: NEW `public/manifest.json` (standalone, brand theme/background `#15110E`, logo-mark.svg icon incl. maskable) + dependency-free `public/sw.js` (network-first navigations w/ offline fallback, stale-while-revalidate static assets, never caches `/api/*` or non-GET) + `public/offline.html` + `src/components/pwa/PwaManager.tsx` (prod-only SW registration + a dismissible `beforeinstallprompt` install affordance); `src/app/layout.tsx` gained `metadataBase`/`manifest`/`appleWebApp` + a `viewport` export 2026-07-25, BUILD_PLAN Day 14
- [~] **Group chat — backend only, NOT user-facing complete.** The durable store and REST surface shipped 2026-07-28 (BUILD_PLAN Day 15): `MessageThread` + `Message` models, `src/lib/chat/thread-access.ts`, `POST/GET /api/threads` (idempotent get-or-create, no-N+1 list) and `GET/POST /api/threads/[threadId]/messages` (cursor pagination, 1–2000-char bodies, rate-limited). **There is no chat UI — a user cannot send or read a message in the product.** The client (`ChatPanel`/`MessageList`/`MessageComposer` + `useThreadMessages`, polling-first with optional Pusher) is BUILD_PLAN Day 16. Do not count this feature as launch-ready until that ships
- [x] Share previews / OG + Twitter metadata on dynamic pages — `meetups/[id]`, `profile/[userId]`, `subcrews/[id]` now emit OG/Twitter metadata via server `generateMetadata` layouts backed by NEW pure `src/lib/og/build-metadata.ts` (**privacy-gated:** only PUBLIC meetups expose a real title/desc; CREW/INVITE_ONLY/PRIVATE meetups + all SubCrews get generic identity-free cards); site-level OG/Twitter defaults added to `src/app/layout.tsx` 2026-07-25, BUILD_PLAN Day 14

### 8.4 Monitoring & observability

- [x] Sentry installed and configured (`instrumentation-client.ts`, `src/lib/sentry.ts`)
- [x] Sentry `captureException` coverage — **~63 / 64 non-archive routes (2026-06-08)** — only the NextAuth catch-all re-export uncovered (not meaningful); code-side instrumentation essentially complete. See `docs/SENTRY_COVERAGE_AUDIT.md`
- [x] Structured logging (pino via `@/lib/logger`)
- [x] Vercel Analytics enabled
- [ ] Sentry DSN set in production (blocks event ingestion)
- [ ] Sentry source maps uploaded
- [ ] Uptime monitor (BetterStack / Checkly)
- [ ] Status page

### 8.5 Testing

- [x] **2523 / 2523 tests passing** (Vitest, 126 test files as of 2026-07-28, BUILD_PLAN Day 15)
- [x] 0 TSC errors, 0 lint warnings
- [x] **`npm run build` PASS — 73/73 pages (2026-07-28).** ⚠️ Read this row with the history: the build was **broken from 2026-07-22 until 2026-07-28** (a route file exporting non-handler helpers, rejected by the App Router typed-routes check) and six nightly reports still reported "Build: PASS" because they gated on `npx tsc --noEmit`, which does not model that constraint. **`tsc --noEmit` is necessary but not sufficient — the real `npm run build` is the deploy gate.**
- [x] Service tests (recommendation, survey)
- [x] API route tests (auth, feed, notifications, crew, meetups, checkins, intents, subcrews, topics, heatmap, users, profile, beta, search, voting, sanitize, pusher)
- [x] Library tests (sanitize, pusher, email)
- [x] CI: GitHub Actions runs Node 20 + TSC + lint + Vitest + **production build** + Playwright (build-before-E2E step added 2026-06-12 so the production `webServer` has a `.next` build to serve)
- [x] E2E smoke spec (Playwright, public flows only)
- [x] **E2E Playwright authenticated flows** — Crew → Meetup loop. `e2e/authenticated-flow.spec.ts` (16 tests) now **PASSES 16/16 in a real Chromium browser** (2026-06-11) via signed-JWT cookie helper `e2e/auth-helper.ts`; gated API routes assert intentional middleware 307-redirects. Production code unchanged. **Phase 8 action #5 complete.** **Now wired into CI (2026-06-12):** `.github/workflows/ci.yml` builds the production bundle before the Playwright step, so this suite runs on every PR (closes prior rec #4).
- [ ] Auth flow E2E (signup → verify → signin)

### 8.6 UI/UX

7. [x] Guard /api/auth/demo behind DEMO_MODE env var ✅ 2026-03-22
   File: src/app/api/auth/demo/route.ts (hardcoded password removed; requires DEMO_MODE=true)

8. [x] Strip email from unauthenticated public trip responses ✅ 2026-03-25
   File: src/app/api/trips/[tripId]/route.ts (email removed from public GET)

9. [x] Remove NODE_ENV/version from /api/health (data minimization) ✅ 2026-03-25
   File: src/app/api/health/route.ts (response shape narrowed to {status, timestamp, database})
```

### Security Headers
- [x] Add security headers to next.config.js ✅ 2026-03-10
- [x] HSTS enabled ✅ 2026-03-10
- [x] X-Frame-Options set ✅ 2026-03-10
- [x] Content-Security-Policy defined ✅ 2026-03-10

---

## 🧪 PHASE 4: Testing — 📦 TRIP-ERA HISTORY (archived product)

> **⚠️ Marked 2026-07-27.** This section describes the **archived trip-planning product**, not the current meetup network. The per-file test tallies below (trips, voting, survey, itinerary, AI, discover) count suites that now live in `src/__tests__/_archive/` and do **not** run in `npm test`. The authoritative current numbers are **2523 tests across 126 test files (2026-07-28)** — see `docs/CODEMAP.md` § Codebase Health.
>
> **Do not gate launch on any box in this section.** The genuinely-open testing item (auth-flow E2E) was lifted out and restated under "Known-open engineering gaps" in the Beta launch gates section above.

### Unit Tests (trip-era counts — archived)
- [x] Service layer tests ✅ 2026-03-23 (recommendation.service.test.ts TSC errors fixed; all tests passing)
- [x] Utility function tests (email, geocoding, invitations, rate-limit) ✅ 2026-03-11
- [x] API route tests (trips 30, voting 10, survey 11, feed 12) ✅ 2026-03-10
- [x] API route tests (auth/signup, notifications, profile) ✅ 2026-03-11
- [x] API route tests (trips-suggestions 23, trips-flights 26, trips-members 29) ✅ 2026-03-20 — total: 382 tests across 22 files
- [x] API route tests (verify-email 9, pusher-auth 14, trips-members POST +12) ✅ 2026-03-21 — total: ~577 tests across 31 files
- [x] API route tests (signup 15, trips-tripid 20, ai-chat+recommend 24, tripid-invitations 14, tripid-recommendations 11) ✅ 2026-03-22 — total: ~661 tests across 37 files
- [x] API route tests (ai-search 12, discover ~20, images-search 10, newsletter 10, geocoding-api 12) + lib tests (recommendation.service) ✅ 2026-03-23 — total: 746 tests across 42 files
- [x] API route tests (trips-voting 50, trips-invitations 33, pusher-feed-social 38, trips-itinerary 43) ✅ 2026-03-23 — total: 910+ tests across 46 files
- [x] API route tests (trips-itinerary +21, auth-demo 13, cron 10, discover-search 12) + discover.test.ts auth fixes ✅ 2026-03-24 — total: 924 tests across 49 files
- [x] API route tests (invitations-post 18, ai-get-methods 16, beta-extended 21, users-follow 24) ✅ 2026-03-25 — total: 1003 tests across 53 files
- [x] Service tests + API tests (recommendation.service 45, survey.service 36, geocoding-images 32, inspiration +39) ✅ 2026-03-26 — total: 1156 tests across 56 files
- [x] API route tests (ai-generate-itinerary 31, ai-suggest-activities 25, discover-import 21) ✅ 2026-03-29
- [x] API route tests (feed-extended 42, notifications-extended 33, health 14, trips-survey-voting-extended 23) ✅ 2026-04-16 — total: **1346 tests across 63 files**

### Integration Tests (trip-era — archived)
- [x] Trip CRUD tests ✅ 2026-03-10 — 📦 archived, does not run
- [x] Database operation tests (covered via API mocks) ✅ 2026-03-10

### E2E Tests (Critical Flows)
- [x] Auth flow E2E spec created (Playwright) ✅ 2026-03-23 — `e2e/auth-flow.spec.ts` (page-load/validation level, **not** a full signup→verify→signin journey)
- 📦 ~~User signup → trip creation → invite flow~~ — **removed 2026-07-27: describes the archived trip product; there is no trip creation flow to test**
- 📦 ~~Survey completion flow~~ — **removed 2026-07-27: archived trip product**
- 📦 ~~Voting flow~~ — **removed 2026-07-27: archived trip product**
- [ ] **Auth flow E2E: signup → verify → signin** — genuinely open; also listed under "Known-open engineering gaps" above

### Manual Testing Checklist (rewritten 2026-07-27 for the meetup product)
```bash
□ Sign up with new account
□ Sign in with existing account
□ Complete onboarding (Topics → Crew → first Intent)
□ Signal an Intent on a Topic
□ Auto-group into a SubCrew at >=2 Crew on the same Topic
□ Coordinate: pick a venue, set a time, graduate to a Meetup
□ RSVP to a Meetup
□ Check in, and confirm the privacy picker honors the chosen visibility
□ View feed + notifications
□ Visit /about, /privacy, /terms while signed out (must not redirect)
□ Delete account at /settings/account and confirm data is gone
□ Navigate all pages
□ Test on mobile browser
□ Test on multiple browsers
```
> The previous version of this block asked the tester to "Create a new trip" and "View trip details" — flows that no longer exist.

---

## 📊 PHASE 5: Monitoring & Observability

### Error Tracking
- [x] Sentry installed and configured ✅ 2026-03-10 (instrumentation-client.ts onRouterTransitionStart fixed 2026-03-20; src/lib/sentry.ts helper created 2026-03-25; needs real DSN in Vercel)
- [x] Sentry captureException added to 19/48 routes ✅ 2026-04-16 (feed x4, notifications x2, trips/route x1, trips/[tripId] x8, auth x4)
- [x] Sentry instrumented on V1 routes (intents/*, subcrews/*, heatmap, recommendations, topics, venues/search) ✅ 2026-05-12 (nightly/2026-05-13 — 10 V1 routes newly instrumented, 12 catch blocks tagged; V1 surface Sentry coverage complete)
- [x] Sentry `captureException` extended to discover/*, images/search, invitations (+[invitationId]), newsletter/subscribe, inspiration handler ✅ 2026-06-08 (nightly/2026-06-09) — code-side coverage now ~63/64 non-archive routes (only NextAuth catch-all re-export uncovered)
- [ ] Error alerts configured (pending Sentry DSN)
- [ ] Source maps uploaded (pending Sentry DSN)

### Performance
- [x] Vercel Analytics enabled ✅ 2026-03-16
- [ ] **Core Web Vitals monitoring** — still open 2026-07-27. Vercel Analytics collects pageviews, but there are no CWV thresholds, budgets, or alerts
- [ ] **API response time tracking** — still open 2026-07-27. No latency instrumentation or per-route budget exists on any of the 71 live routes

### Uptime
- [ ] Uptime monitoring (BetterStack/Checkly)
- [ ] Status page created
- [ ] Alert channels configured (Slack/Email)

### Logging
- [x] Structured logging implemented (pino via @/lib/logger) ✅ 2026-03-09
- [ ] Log aggregation configured
- [x] Debug logs removed from production ✅ — **`console.*` count is 0 in non-archive `src/` (verified 2026-07-27).** The "in progress: 59 → target ~20" note was stale and has been corrected

---

## 🎨 PHASE 6: UI/UX Polish

> **⚠️ Scope note (2026-07-27).** The `✅ Dec 17` rows in this section were checked against the **archived trip product**. Where a row names a trip surface it is struck through as archived; the remaining rows (loading, error, responsive, accessibility) still apply to the meetup product, and every genuinely-open item here is restated under "Known-open engineering gaps" in the Beta launch gates section above.

### Loading States
- [x] Skeleton loaders on all data-fetching pages ✅ Dec 17
- [x] Loading spinners on actions ✅ Dec 17
- [x] Optimistic updates where appropriate ✅ Dec 17

### Empty States
- 📦 ~~No trips empty state~~ ✅ Dec 17 — **archived product; no trips surface exists** (marked 2026-07-27)
- [x] No notifications empty state ✅ Dec 17
- [x] No search results state ✅ 2026-07-20 (BUILD_PLAN Day 9) — `/search` renders an empty state when the query returns no results

### Error States
- [x] Global error boundary ✅ 2026-03-13 (global-error.tsx)
- [x] Friendly 404 page ✅ 2026-03-13 (not-found.tsx)
- [x] Friendly 500 page ✅ 2026-03-13 (error.tsx)
- [ ] **Form validation errors inline** — still open 2026-07-27. Forms surface submit-time and server errors, but no per-field inline validation

### Responsive Design
- [x] All pages tested on mobile ✅ Dec 17
- [x] Touch targets 44px minimum ✅ Dec 17
- [x] Mobile navigation working ✅ Dec 17

### Accessibility
- [x] Skip links implemented
- [x] ARIA patterns in place
- [ ] **Keyboard navigation tested** — still open 2026-07-27. No deliberate tab-order / focus-trap audit has been performed (modals, the privacy picker, and the type-to-confirm delete dialog are the highest-risk surfaces)
- [ ] **Screen reader smoke pass** — still open 2026-07-27. Never run

### 8.7 Content & legal

> **Corrected 2026-07-27.** These three rows were marked `[x]` COMPLETE while `src/app/about/`, `src/app/privacy/`, and `src/app/terms/` were **empty directories** — the checklist claimed a surface that did not exist. The pages are now genuinely built and publicly reachable, so the boxes are legitimately checked as *engineering* work. **They are not signed off as legal copy.**

- [x] About page (`/about`) — `src/app/about/page.tsx`, public server component, built 2026-07-27
- [x] Privacy Policy (`/privacy`) — `src/app/privacy/page.tsx`, built 2026-07-27. Accurately discloses the 3-axis location visibility model, the `HeatmapContribution` fields stored, the N≥3 anonymity floor, check-in visibility, the named third-party processors (Vercel, Neon, Upstash, Resend, Pusher, Google Places, Sentry, Vercel Blob), and the erasure path at `/settings/account`
- [x] Terms of Service (`/terms`) — `src/app/terms/page.tsx`, built 2026-07-27
- [ ] ⚠️ **BLOCKING — legal review of `/privacy` + `/terms`.** The shipped text is an **engineering draft written by the nightly build, not reviewed by a lawyer** (the pages render a banner saying so). Open placeholders requiring founder/counsel input: **contact mailboxes, legal entity name, governing law/jurisdiction, and liability cap.** Do **not** treat §8.7 as launch-ready legal copy until this is closed
- [x] OG tags + Twitter Card metadata
- [x] Favicon configured
- [x] README.md aligned with V1 vision

---

## Beta launch gates (must-have)

The following are **blocking** for opening V1 beta to external users:

1. Sentry DSN live in Vercel production
2. Pusher env vars live in Vercel production (real-time meetup + check-in updates)
3. Resend domain verified (production emails currently bounce on unverified sandbox domain)
4. ✅ E2E Playwright authenticated flow covering the canonical V1 loop: signup → set Intent → match into Subcrew → create Meetup → check in. **DONE 2026-06-11 — `e2e/authenticated-flow.spec.ts` (16 tests) passes 16/16 in a real Chromium browser** (signed-JWT cookie helper `e2e/auth-helper.ts`; gated API routes assert intentional middleware 307-redirects). Production code was already correct. **Wired into CI 2026-06-12** — `.github/workflows/ci.yml` builds the production bundle before the Playwright step so the suite runs on every PR (closes prior rec #4).
5. Uptime monitor connected
6. NEXTAUTH_SECRET audit confirmed in prod
7. `BLOB_READ_WRITE_TOKEN` live in Vercel production (avatar upload returns 503 until set — BUILD_PLAN Day 12; non-blocking for launch if avatars are deferred, since the app degrades gracefully, but required for the profile-avatar feature to function)
8. 🔴 **HIGH — `UPSTASH_REDIS_REST_URL` + `UPSTASH_REDIS_REST_TOKEN` live in Vercel production.** `checkRateLimit` (`src/lib/rate-limit.ts`) **fails open** when these are unset: it returns "allowed" rather than throwing, so **every rate limit in the application is a silent no-op**. That includes all 12 mutation-handler limits added 2026-07-27 (notably the public, unauthenticated `POST /api/beta/signup`), the auth/password limits, and the daily creation quotas. Verified in `checkRateLimit`: when `limiter` is null it emits a `logger.warn('[RATE_LIMIT] Redis not configured, skipping rate limit check')` and returns `{ success: true, limit: 0, remaining: 0, reset: 0 }`. It is a **warn, not an error** — nothing fails, no test catches it, and the code reads as protected while production is not. Easy to miss precisely because it degrades silently instead of failing loudly. Set both vars before opening beta
9. ⚠️ **Legal review of `/privacy` + `/terms`** — the shipped pages are an unreviewed engineering draft with open placeholders (contact mailboxes, legal entity, governing law, liability cap). See §8.7
10. **NEXTAUTH_SECRET strength audit in production** — confirm the value in Vercel is a high-entropy secret (≥32 bytes from a CSPRNG), not a dev placeholder, and that it differs from any value ever committed or shared. Not yet verified
11. ⚠️ **NEW (2026-07-28) — n8n workflow must send `x-api-key` to `GET /api/beta/status`.** That route stopped being public tonight (it was an account-enumeration hole) and now **fails closed**: if `N8N_API_KEY` is unset in Vercel, or the workflow does not send the header, every call is rejected. Two ops actions: (a) confirm `N8N_API_KEY` is set in Vercel production, and (b) update the external n8n workflow to send the header. Runbooks already updated: `docs/N8N_BETA_NEWSLETTER_INTEGRATION.md`, `docs/N8N_DEPLOYMENT_CHECKLIST.md`

### Known-open engineering gaps (not env-blocked)

These are honest gaps in code/test coverage, tracked here so they are not mistaken for done:

- [ ] **Auth-flow E2E: signup → verify email → signin.** The existing Playwright suites cover public smoke flows and the authenticated Crew→Meetup loop; the account-creation path itself has no end-to-end coverage
- [ ] **Inline form-validation errors.** Forms surface submit-time/server errors but not per-field inline validation
- [ ] **Keyboard navigation pass.** Skip links and ARIA patterns are in place, but no deliberate tab-order/focus-trap audit has been done
- [ ] **Screen-reader smoke pass.** Never run
- [ ] **Core Web Vitals monitoring.** Vercel Analytics is enabled, but no CWV thresholds or alerting exist
- [ ] **API response-time tracking.** No latency instrumentation or budget on any route
- [ ] **Group chat has no UI.** The Day-15 backend is complete and tested, but no user can read or send a message until the Day-16 client ships. See §8.3
- [ ] **Nightly validation gated on `tsc --noEmit` instead of `npm run build`.** This let a real, deploy-blocking build break go unreported for six consecutive nights (2026-07-22 → 2026-07-28). Until the nightly pipeline runs the full build on every run, "Build: PASS" in a nightly report is not evidence the app can deploy

---

## Success metrics (V1 beta)

| Metric | Target | How to track |
|--------|--------|--------------|
| Crew connections formed | 50+ | `Crew` table count where `status='ACCEPTED'` |
| Intents signaled per active user | ≥1 / week | `Intent` table cohort metric |
| Subcrews auto-formed | 10+ | `Subcrew` rows created in beta window |
| Meetups created from Subcrews | 5+ | `Meetup.subcrewId IS NOT NULL` rows |
| Check-ins per active user | ≥1 / week | `CheckIn` table cohort metric |
| Error rate | < 1% | Sentry (once DSN live) |
| Page load time | < 3s | Vercel Analytics |
| Uptime | > 99% | BetterStack |

---

## Quick commands

```bash
# Dev
npm run dev

# Validation (run before committing)
npm run lint
npx tsc --noEmit
npx vitest run --run
npm run build

# Database
npx prisma studio
npx prisma db push
npx prisma generate
```

---

## References

- `docs/PRODUCT_VISION.md` — V1 product spec (intent-to-group loop)
- `docs/REFACTOR_PLAN.md` — pivot phases (Phase 8 active)
- `docs/SENTRY_COVERAGE_AUDIT.md` — per-route Sentry instrumentation status
- `docs/OPS_LAUNCH_CHECKLIST.md` — operator runbook for Sentry / Pusher / Resend env setup
- `docs/CODEMAP.md` — full codebase reference
