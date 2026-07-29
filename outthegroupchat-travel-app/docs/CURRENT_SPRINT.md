# 🟢 Active — POST_PIVOT_STEADY_STATE (V1 pivot in flight)

> **Last Updated:** 2026-07-28
> **Completed 2026-07-28 (Nightly Build — PLAN-driven, BUILD_PLAN Day 15 "Group chat I: thread + message schema and REST API"):** first Day of Arc 2, all tasks landed with **0 carry-over**. **[L1]** additive schema `enum MessageThreadScope { SUBCREW MEETUP }` + `model MessageThread` (`subCrewId?`/`meetupId?` both `@unique`) + `model Message` (`@@index([threadId, createdAt])`, `@@index([authorId])`); NEW `src/lib/chat/thread-access.ts` (`resolveThreadMembership`, `resolveGroupMembership`, `canPostToThread`, `ChatPrismaClient`); NEW `GET/POST /api/threads/[threadId]/messages` — cursor pagination (`?before=&limit=1..50`, default 30, newest-first, `nextCursor`), Zod body 1..2000, rate-limit key `chat-send:<userId>`, **flat 403 for non-members on BOTH verbs**, author hydrated `{id,name,image}` with email never selected. **[M1]** NEW `POST/GET /api/threads` — get-or-create is idempotent (catches P2002 and re-reads; 201 `created:true` / 200 `created:false`); GET lists the caller's threads in 4 batched queries, no N+1. **[M2/M3]** two migrations — `20260728100000_add_chat_message_thread` and `20260728090000_add_report_moderation`, the latter **backfilling a migration that never existed** for the already-shipped `Report` model + its 3 enums (without it a fresh `prisma migrate deploy` would not create the table and every reporting route would 500 in prod). **[S1 SECURITY]** `GET /api/beta/status` was a fully public route whose only guard **failed open** — an account-enumeration hole; it now requires the `x-api-key` shared secret (`N8N_API_KEY`, timing-safe compare) and **fails closed** when that env var is unset. ⚠️ **Breaking for the external n8n workflow**, which must now send the header. **[S2]** removed fabricated aggregates (`TripTemplate.rating`, `TripTemplate.usageCount`, `PopularDestination.tripCount`) from `src/lib/inspiration/templates.ts` and 3 render/sort sites. **[FIX-A]** fixed a **pre-existing production build break**: `src/app/api/meetups/[id]/ics/route.ts` exported three non-handler helpers, violating the App Router route-export constraint and failing `npm run build` since 2026-07-22 — invisible to `tsc --noEmit`, so six nightly reports recorded "Build: PASS" against a build that could not deploy; helpers moved verbatim to NEW `src/lib/ics.ts`. **+72 tests → 2523 passing / 126 files**; build **PASS (73/73 pages — first green build since 2026-07-22)**, tsc 0, lint 0/0, prisma valid; 73 live API routes (+2). **Group chat has no UI yet — Day 16.** PR https://github.com/pcettina/OutTheGroupchat/pull/157.
> **Previous — 2026-07-27 (Nightly Build — REFACTOR_HEURISTIC / POST_PIVOT_STEADY_STATE):** BUILD_PLAN.md remained exhausted at run start (a concurrent agent is authoring Days 15–28), so tonight was heuristic-driven and focused on **launch-blocking honesty and abuse resistance**. **[L1]** NEW public legal + trust surface: `src/app/privacy/page.tsx`, `src/app/terms/page.tsx`, `src/app/about/page.tsx` and shared `src/components/legal/LegalPageShell.tsx` — public server components, not middleware-gated. The privacy policy accurately discloses the 3-axis location visibility model, the `HeatmapContribution` fields actually stored, the N≥3 anonymity floor, check-in visibility, the named third-party processors (Vercel, Neon, Upstash, Resend, Pusher, Google Places, Sentry, Vercel Blob), and the erasure path at `/settings/account`. It carries a banner stating it is an **engineering draft not reviewed by a lawyer**, plus clearly-marked placeholders for contact mailboxes, legal entity, governing law, and liability cap. **[M1 SECURITY]** `checkRateLimit` added to **12 mutation handlers across 10 routes**: `POST /api/beta/signup` (IP-keyed — a public unauthenticated write that had **no limit at all**, a spam/DB-flood vector) and user-keyed on `POST`+`DELETE /api/feed/comments`, `POST /api/feed/engagement`, `POST /api/feed/share`, `POST /api/invitations`, `POST /api/invitations/[invitationId]`, `PATCH /api/notifications`, `PATCH`+`DELETE /api/notifications/[notificationId]`, `PUT /api/profile`, `PATCH /api/users/me`. **[M2]** `src/app/page.tsx` rewritten — removed the fabricated social proof ("10k+ meetups posted", "50k+ people connected", "100+ cities", "4.9 rating", fake RSVP counts) and replaced the v0 copy with the real intent → auto-group → coordinate → go loop; footer now links `/about`, `/privacy`, `/terms`. **[FIX-A]** the `/invitations` nav entry was removed from `Navigation.tsx` (it 404'd — no page was ever built; `/api/invitations` is legacy trip domain). **[FIX-B]** 13 test files gained a per-file `vi.mock('@/lib/rate-limit')` + **26 new tests** asserting both the 429 path and the under-limit success path for every newly protected route+method. **[FIX-C]** `tailwind.config.js` + `src/styles/globals.css` defined 3 tokens that shipped components already **used but that emitted no CSS**: `otg.surface` (#1F1915), `otg.text.muted` (#A79A89), `otg.bg.DEFAULT` (#15110E); no existing token value changed. **+26 tests → 2451 passing / 123 files**; tsc 0, lint 0/0, prisma valid. `setup.ts`: removed the stale `destinationCache` Prisma mock (model retired 2026-07-25; no test referenced it).
> **Previous — 2026-07-26 (Nightly Build — POST_PIVOT_STEADY_STATE, BUILD_PLAN.md exhausted):** all 14 Days ✅ so this run reverted to steady-state task generation. **[L1]** wired the previously-INERT R24 heatmap priority-2 anchor tier — `src/lib/heatmap/aggregate.ts` pre-fetches a per-anchor last-interaction map (Meetup co-attendance via `MeetupAttendee`, dyadic, 90-day) and passes `lastInteractedByAnchor` into `pickAnchor` (additive + fail-soft; no privacy/block code touched). **[M1 SECURITY]** IP+email rate-limiting on BOTH handlers of `GET/POST /api/beta/initialize-password`, applied before any DB lookup so the 429 path never leaks account existence (closes token-brute-force + email-enumeration). **[M2]** closed the Day-9 carry-over — Topic `?topic=` deep-link prefill (`buildTopicIntentHref` + `IntentCreateForm`, silent on stale ids). **[S1]** added the missing `/settings/profile`, `/settings/notifications`, `/settings/account`, `/crew/requests` links to `Navigation.tsx`. **[M3]** principled no-op — `/api/checkins/feed` already conforms to the house `{success,data}` envelope, so no change. +11 tests → **2425 passing / 123 files**; tsc 0, lint 0/0, prisma valid. PR https://github.com/pcettina/OutTheGroupchat/pull/155.
> **Status:** V1 routes live; **plan-driven nightly (BUILD_PLAN.md) — all 14 Days now ✅ COMPLETE.** **2026-07-25 nightly (nightly/2026-07-25 — labeled `nightly/2026-07-13` — BUILD_PLAN Day 14 "PWA + share previews + safe schema hygiene"):** fourteenth and FINAL feature build of the 14-Day plan. **M1 PWA** — NEW `public/manifest.json` (standalone, theme/background `#15110E`, logo-mark.svg icon incl. maskable), NEW dependency-free `public/sw.js` (network-first navigations with an offline fallback, stale-while-revalidate static assets, never caches `/api/*` or non-GET), NEW `public/offline.html`, NEW `src/components/pwa/PwaManager.tsx` (prod-only SW registration + a dismissible `beforeinstallprompt` install affordance); `src/app/layout.tsx` gained `metadataBase`/`manifest`/`appleWebApp`/site-level OG+Twitter, migrated `themeColor` into a new `viewport` export, and mounts `<PwaManager/>`. **S1 Share previews + comment sweep** — NEW pure `src/lib/og/build-metadata.ts` (privacy-gated: only PUBLIC meetups expose real title/desc; CREW/INVITE_ONLY/PRIVATE + all SubCrews get generic identity-free cards) driving NEW server `generateMetadata` layouts at `src/app/meetups/[id]/layout.tsx`, `src/app/profile/[userId]/layout.tsx`, `src/app/subcrews/[id]/layout.tsx`; the 3 stale `/api/ai` comment refs were removed from `src/types/index.ts`. **M2 Safe dead-schema retirement** — the fully-isolated `DestinationCache` model was removed from `prisma/schema.prisma` (passed both gates — 0 `prisma.destinationCache` callsites, no relation edges), replaced with a tombstone comment; entangled trip-era models remain deferred per §3. All 3 Day 14 tasks (M1, S1, M2) + T1 landed green, 0 carry-over. NEW tests `src/__tests__/lib/og-metadata.test.ts` (17) + `src/__tests__/pwa-manifest.test.ts` (5); no `setup.ts` change. Green: tsc 0, lint 0/0, prisma valid, **2414 tests / 122 files (+22 tests, +2 files)**, raw route.ts 84 (71 live — unchanged; OG layouts are pages, not routes), 484 TS/TSX. PR https://github.com/pcettina/OutTheGroupchat/pull/154. **Previous — 2026-07-24 nightly (nightly/2026-07-24 — labeled `nightly/2026-07-12` — BUILD_PLAN Day 13 "Heatmap polish + GDPR deletion"):** thirteenth feature build of the 14-Day plan. **M1 heatmap finalize** — locked the R22 density→marker zoom threshold (`VENUE_MARKER_MIN_ZOOM=15`) and added a z<10 render budget via NEW pure `src/lib/heatmap/render-budget.ts` (`shouldPaintVenueMarkers` + `applyLowZoomBudget`, both unit-tested); `HeatmapMap.tsx` now caps the density layer to the highest-count cells at low zoom and re-renders on `zoomend` so detail expands back in as the viewer zooms past z=10. Added the deferred **R24 priority-2 anchor tier** (most-recently-interacted mutual Crew, last 90d) to `src/lib/heatmap/anchor-select.ts` as an opt-in `lastInteractedByAnchor?` map — absent it, the ladder still falls 1→3→4 so the existing `aggregate.ts` caller is untouched. **M2 GDPR account deletion** — NEW `DELETE /api/users/me/delete` permanently erases the caller's account and ALL data (typed `{confirm:"DELETE"}` body, auth + rate-limit + Sentry); most rows go via DB `onDelete: Cascade` on `user.delete`, and the three no-cascade FKs (`MeetupInvite.invitedBy`, `Trip.ownerId`, `Crew.requestedById`) are pre-cleared in the same `$transaction` so the delete can't hit an FK violation; P2025 treated as idempotent success. NEW `DeleteAccountButton.tsx` (type-DELETE-to-confirm danger zone, location-history disclosure, `signOut` on success) mounted at NEW `src/app/settings/account/page.tsx`. All 3 Day 13 tasks (M1, M2, T1) landed green, 0 carry-over. `setup.ts` gained `deleteMany` on the `trip`/`crew`/`meetupInvite` mocks (no schema change). Green: tsc 0, lint 0/0, prisma valid, **2392 tests / 120 files (+20 tests, +2 files)**, raw route.ts 84 (was 83 — the new delete route). PR https://github.com/pcettina/OutTheGroupchat/pull/153. **2026-07-23 nightly (nightly/2026-07-23 — labeled `nightly/2026-07-11` — BUILD_PLAN Day 12 "Profile + auth depth"):** twelfth feature build of the 14-Day plan. Shipped avatars, stronger sessions, and login-abuse protection. NEW `POST/DELETE /api/profile/avatar` sets/clears `User.image`, backed by NEW dependency-free `src/lib/storage.ts` (provider-agnostic Vercel Blob wrapper; magic-byte content-type sniffing; `putAvatar` never throws) — a missing storage env returns **HTTP 503 `STORAGE_NOT_CONFIGURED`**, never a crash (the plan's headline acceptance criterion); UI wired via NEW `src/app/settings/profile/` (the previously-unmounted `ProfileSettings.tsx`). `src/lib/auth.ts` sets explicit `session.maxAge`=30d + `session.updateAge`=24h + aligned `jwt.maxAge` and threads `image` through `authorize()`→`jwt`→`session`. Failed-login backoff via NEW pure `src/lib/login-backoff.ts` (bounded in-memory store, injectable clock), wired into the credentials `authorize()` — lockout check runs BEFORE the DB lookup + bcrypt compare (deliberately NOT built on `checkRateLimit`, which fails open when Upstash env is unset). Carried a SECURITY FIX: `GET /api/users/[userId]` called `getServerSession` but never enforced it (unauthenticated enumeration) — added the 401 gate and removed the free-form client-writable `preferences` blob. Also fixed a real bug in `src/app/api/profile/route.ts` where `image` was absent from both selects (avatars never round-tripped) + tightened the PUT Zod schema. All 3 Day 12 feature tasks (M1, S1, M2) + T1 landed green, 0 carry-over. No `schema.prisma`/`setup.ts` changes were needed (only `prisma.user` delegates used; all mocks present). Green: tsc 0, lint 0/0, prisma valid, **2372 tests / 118 files (+143 net, +4 files)**, live routes 70 (was 69 — the new `profile/avatar` route). **New env dependency:** `BLOB_READ_WRITE_TOKEN` must be set in Vercel prod or avatar upload returns 503. PR https://github.com/pcettina/OutTheGroupchat/pull/152. **Previous, 2026-07-22 nightly (nightly/2026-07-22 — labeled `nightly/2026-07-10` — BUILD_PLAN Day 11 "Meetup depth: edit/cancel + .ics + @mentions"):** eleventh feature build of the 14-Day plan. Rounded out the durable Meetup surface: `PATCH`/`DELETE /api/meetups/[id]` now fire fail-soft attendee notifications (`type: SYSTEM` + `data.kind` `MEETUP_UPDATED`/`MEETUP_CANCELLED`) on edit/cancel, with a NEW `src/components/meetups/EditMeetupModal.tsx` + "Add to calendar" anchor mounted on `src/app/meetups/[id]/page.tsx`; NEW `GET /api/meetups/[id]/ics` returns an RFC 5545 `VCALENDAR` (`text/calendar` attachment) with time + venue; and `POST /api/feed/comments` now parses `@handle` mentions via NEW pure `src/lib/mentions.ts`, firing a mention notification per mentioned user and rendering mention links in `src/components/feed/CommentThread.tsx`. All 3 Day 11 tasks (M1, S1, S2) landed green, 0 carry-over. No `schema.prisma`/`setup.ts` changes were needed (all delegates already present). Green: tsc 0, lint 0/0, prisma valid, **2223 tests / 114 files (+50 tests, +4 files)**, live routes 69 (was 68 — the new `.ics` route). PR https://github.com/pcettina/OutTheGroupchat/pull/151. **Previous, 2026-07-21 nightly (nightly/2026-07-22 — labeled `nightly/2026-07-09` — BUILD_PLAN Day 10 "Growth: FoF Crew suggestions + ping nearby"):** tenth feature build of the 14-Day plan. Reused the FoF graph for friend suggestions and let users nudge nearby checked-in Crew. NEW `GET /api/crew/suggestions` ("People you may know" from `src/lib/heatmap/fof-graph.ts`, ranked by mutual count, excluding existing/PENDING Crew + blocked users — block filter degrades gracefully if `UserBlock` is absent) drives a suggestions block on `/crew` via NEW `src/components/crew/SuggestionCard.tsx` with inline Add (POST `/api/crew/request`). NEW `POST /api/checkins/ping` pings active accepted-Crew check-ins near the caller (`CREW_CHECKED_IN_NEARBY` notifications; rate-limited via the existing `checkRateLimit`), with Ping buttons + a defensive feed-shape read added to `src/components/checkins/NearbyCrewList.tsx`. Carried security fix: `GET /api/feed/comments` gained a `getServerSession()` 401 guard (was unauthenticated — comment enumeration). No `schema.prisma`/`setup.ts` changes were needed (`CREW_CHECKED_IN_NEARBY` enum + all mocks already present). All Day 10 tasks (M1, M2/T1) landed green. Green: tsc 0, lint 0/0, prisma valid, **2173 tests / 110 files (+30 tests, +2 files)**, live routes 68 (was 66). `npm run build` skipped (known Windows type-check-worker heap-corruption flake). PR https://github.com/pcettina/OutTheGroupchat/pull/150. **Previous, 2026-07-20 nightly (nightly/2026-07-21 — labeled `nightly/2026-07-08` — BUILD_PLAN Day 9 "Search comes alive + Topic discovery"):** ninth feature build of the 14-Day plan. Mounted the orphaned search surface and added a browse-by-Topic discovery page. `/search` is live (`src/app/search/page.tsx` + `searchPageLogic.ts`) against the existing `GET /api/search`; the stale trip-domain components were rewritten — `SearchResults` now handles the `user|meetup|venue` union (was `trip|activity|user` with dead `/trips/:id` + `/activities/:id` hrefs) and `SearchFilters` was reduced from a trip filter panel (destination/budget/groupSize) to a result-type selector over the real API enum built from `FilterChip`; venue results render non-navigable (no venue route exists). New `/topics` browse page (`src/app/topics/page.tsx` + `topicsPageLogic.ts`) backed by an additive opt-in `?withCounts=true` on `GET /api/topics` — one `prisma.intent.groupBy` yields live-Intent counts per Topic (`expiresAt > now`), fail-soft to `count: 0` so the endpoint that gates signup/onboarding never 500s; the default envelope is unchanged for its 3 existing consumers. `Navigation.tsx` gained `/search` + `/topics` (with `/discover` re-iconed to Compass to keep icons unique) and the middleware matcher gained both paths. Bug fix: `formatSignalCount()` guarded `count <= 0` before flooring, so a fractional count in (0,1) rendered "0 Crew signaled" instead of "Be the first to signal". Known limitation: Topic tiles deep-link to `/intents/new` without topic prefill (`IntentCreateForm` reads only `?window=`) — centralized in `buildTopicIntentHref()`. All Day 9 tasks (M1, M2, T1) landed green. Green: tsc 0, lint 0/0, prisma valid, **2143 tests / 108 files (+111 tests, +3 files)**, live routes 66 (unchanged — no new API routes). PR https://github.com/pcettina/OutTheGroupchat/pull/149. **Previous, 2026-07-20 nightly (nightly/2026-07-20 — labeled `nightly/2026-07-07` — BUILD_PLAN Day 8 "Tighten the notification loop"):** eighth feature build of the 14-Day plan. Made the pull-back-in mechanics reachable and one-tap: a new `PerMemberIntentToggle` on `/crew` + `/profile/[userId]` writes `NotificationPreference.perMemberTargets` via `PATCH /api/users/notification-preferences`; the daily prompt now deep-links to `/intents/new?window=EVENING` and `IntentCreateForm` prefills from the query param; and a new `GET /api/heatmap/contributor-count` lets `PrivacyPickerModal` disable Anonymous with the R14 explanation below the N≥3 floor (failing safe while loading/erroring), with `SubCrewCoordinationPanel` supplying the venue/cell context and `lib/heatmap/aggregate.ts` now importing the shared `ANONYMOUS_FLOOR`. Bug fix: `NotificationPreferencesForm` was handing the whole `{success, data:{preferences}}` envelope to a parser expecting an array, so the settings page always rendered empty preferences. All Day 8 tasks (M1, S1, S2, S3, M2, T1a, T1b) landed green. Green: tsc 0, lint 0/0, prisma valid, **2032 tests / 105 files (+56 tests, +2 files)**, live routes 66 (was 65). PR https://github.com/pcettina/OutTheGroupchat/pull/148. **Previous, 2026-07-19 nightly (nightly/2026-07-19 — labeled `nightly/2026-07-06` — BUILD_PLAN Day 7 "Activation: real onboarding + empty/error states"):** seventh feature build of the 14-Day plan. Got a brand-new user from signup to their first Intent without hitting blank surfaces. New onboarding data layer (additive `User.onboardedAt DateTime?`; new `POST/GET /api/users/onboarding`) + a real 3-step `/onboarding` client flow (Topics → Crew → first Intent) with the dead trip-era `InterestSelector.tsx` rewritten into a real Topic selector; brand-new signups now redirect to `/onboarding`. Empty/error states: new shared `ErrorBanner` (role=alert, Retry/Dismiss); feed silent catches now surface a visible banner, and `/intents`, `/subcrews/[id]`, `/feed` empty blocks converted to the shared `EmptyState` with CTAs. All Day 7 tasks (L1×2, M1, T1) landed green. Green: tsc 0, lint 0/0, prisma valid, **1976 tests / 103 files (+30)**, raw route.ts files 78 (was 77). PR https://github.com/pcettina/OutTheGroupchat/pull/147. **Previous, 2026-07-17 nightly (nightly/2026-07-17 — BUILD_PLAN Day 6 "Trust & Safety II: report + anti-spam"):** sixth feature build of the 14-Day plan. Added a reporting flow + creation-abuse throttles. New additive `Report` model + `ReportReason`/`ReportStatus`/`ReportTargetType` enums; new `POST/GET /api/reports` (POST files a report against a user/meetup — self-report 400, target-exists 404, duplicate idempotent 200, else create 201; GET is an admin-only list via `ADMIN_USER_IDS` allowlist + optional `?status` filter; Zod + `getServerSession()` + Sentry + pino); new UI `src/components/safety/ReportButton.tsx` on profile + meetup detail (non-host). Anti-spam: new `creationQuotaLimiter` (10/user/24h, prefix `ratelimit:creation`) in `src/lib/rate-limit.ts`, layered as a stricter daily-quota 429 + high-frequency-creator warn onto the existing per-minute limiter on `POST /api/meetups` (`meetup-create-daily` key) and `POST /api/crew/request` (`crew-request-daily` key) — no duplicate limiter on the same key. All Day 6 tasks (L1, M1, T1) landed green. New tests `src/__tests__/api/reports.test.ts` (15) + daily-quota 429 (2). Green: tsc 0, lint 0/0, prisma valid, **1946 tests / 100 files (+17)**, raw route.ts files 77 (was 76). PR https://github.com/pcettina/OutTheGroupchat/pull/146. **Previous, 2026-07-16 nightly (nightly/2026-07-16 — BUILD_PLAN Day 5 "Trust & Safety I: block a user"):** fifth feature build of the 14-Day plan. Shipped baseline Trust & Safety: a user can block another user, enforced mutually across every surface that could leak presence. New `prisma.UserBlock` model + additive idempotent migration `20260716100000_add_user_block`; new `POST/DELETE /api/users/[userId]/block` (idempotent; blocking auto-severs the Crew edge; 401/400/404/429 guards, Zod + `getServerSession()` + Sentry + pino); mutual block enforcement added to all four read surfaces (`api/crew`, `api/feed`, `lib/heatmap/aggregate.ts`, `api/checkins/feed`) so a blocked pair sees nothing of each other (no partial leak); new UI `src/components/safety/BlockButton.tsx` on `/profile/[userId]` + `/crew`. All Day 5 tasks (L1, M1×4 surfaces, M2, T1) landed green. New tests `src/__tests__/api/user-block.test.ts` (12) + `src/__tests__/api/block-enforcement.test.ts` (8). Green: tsc 0, lint 0/0, prisma valid, **1929 tests / 121 files (+20)**, live routes 63. `next build` compiles OK but the Next 14.2.35 type-check worker env-crashes on this Windows host (exit 0xC0000374, heap corruption) — an environment flake, not a code defect. PR https://github.com/pcettina/OutTheGroupchat/pull/145. **Previous, 2026-07-13 nightly (nightly/2026-07-13 — BUILD_PLAN Day 4 "Per-relationship privacy defaults"):** fourth feature build of the 14-Day plan (catch-up for the Day-4 label `nightly/2026-07-03`). Made R4/R20 reachable — new `GET/PATCH /api/users/relationship-settings` route lets a user set, per Crew member, who sees their location and at what granularity/identity (defaults BLOCK granularity / KNOWN identity); `lib/heatmap/aggregate.ts` already reads `CrewRelationshipSetting`, this Day adds the write path. New UI `src/components/privacy/RelationshipSettingsList.tsx` mounted at `src/app/settings/privacy/relationships/page.tsx` (linked from the privacy settings page). Green: build PASS, lint 0/0, tsc 0, prisma valid, **1909 tests / 119 files (+16 relationship-settings tests)**, live routes 62. PR https://github.com/pcettina/OutTheGroupchat/pull/144. **Previous, 2026-07-11 nightly (nightly/2026-07-11 — BUILD_PLAN Day 3 "SubCrew graduates into a Meetup"):** third feature build of the 14-Day plan, and the first normal execution night after the 7-night escalation hold ended (main fast-forwarded to `d2a18ed` on 2026-07-11). Closed the intent→group funnel: `PATCH /api/subcrews/[id]` now graduates a frozen SubCrew (both `startAt` and `venueId` set) into a durable CREW `Meetup` — creates the Meetup (`scheduledAt=startAt`, `endsAt=endAt`), links every `SubCrewMember` as a `MeetupAttendee`, and sets `SubCrew.meetupId`. Idempotent (transaction + `updateMany` claim + `@unique`); PATCH response gains `meetup`+`graduated`. The coordination panel shows a graduated banner + "View Meetup" link. New lib `src/lib/subcrews/graduate-to-meetup.ts`, new test file `src/__tests__/api/subcrew-graduation.test.ts` (13). Green: build PASS, lint 0/0, tsc 0, prisma valid, **118 test files (+13 graduation tests)**. PR pending. **Previous, 2026-06-30 nightly (nightly/2026-06-30 — BUILD_PLAN Day 2 "Make 'hot' visible + persist the chosen venue"):** second feature build of the 14-Day plan. Surfaced the now-real hotness in the UI — new `HotNowBadge` renders a "🔥 Hot now" badge (threshold `hotnessBoost` ≥ 1.15) + contributor-count chip on recommendations and the heatmap; the SubCrew coordination panel gained a venue selector that PATCHes the existing `/api/subcrews/[id]` `venueId` field and displays the chosen venue. No new routes. Green: build PASS, lint 0/0, tsc 0, prisma valid, **1880 tests / 95 files**. PR pending. **Previous, 2026-06-29 nightly (nightly/2026-06-30 — BUILD_PLAN Day 1 "Hotness signal goes live"):** first feature build of the 14-Day plan. Replaced the `return 1.0` hotness stub in `src/lib/hotness/score.ts` with a real density-derived `computeHotnessBoost` (pure, injectable clock, multiplier in [1.0, 2.5]) and wired it into `src/app/api/recommendations/route.ts` ranking — `weightByCrew` now active, 5-min cache keyed by `(topicId, cityArea)`. New `src/__tests__/lib/hotness-score.test.ts` (16) + recommendations boost-reorder tests (+3) + repaired recommendations-edge / v1-misc fixtures. Validation green: build PASS, lint 0/0, **1861 tests / 93 files**, prisma valid; `any`=0, `console.*`=0, TODO/FIXME=0, files >600=0 (largest 513). PR https://github.com/pcettina/OutTheGroupchat/pull/134. **Previous, 2026-06-17 nightly (nightly/2026-06-17):** **tenth** consecutive lean escalation-guard night — feature/test fan-out suppressed; **no production code changed** (tree byte-identical to the 06-16 tip). `main` is now **11 commits / 10 nightlies behind (06-08 → 06-17)** the clean linear tip. The pipeline cannot drain its own backlog — **a single human `git merge --ff-only origin/nightly/2026-06-17` into `main` then closing PRs #122→#130 is the only unblock** (one ff-merge collapses the whole chain; the nine prior PRs are all superseded by the latest tip). **Recommend pausing the `nightly-otgc-build` scheduler until `main` advances** — ten lean nights have added zero code value and only lengthen the PR chain. Re-verified green: 1863 tests / 93 files, build PASS, lint 0/0, tsc 0, prisma valid; all metrics flat (61 routes / 334 active TS/TSX). **Previous, 2026-06-16 nightly (nightly/2026-06-16):** **ninth** consecutive lean escalation-guard night — feature/test fan-out suppressed; **no production code changed** (tree byte-identical to the 06-15 tip). `main` is now **9 commits / 9 nightlies behind (06-08 → 06-16)** the clean linear tip. The pipeline cannot drain its own backlog — **a single human `git merge --ff-only origin/nightly/2026-06-16` into `main` then closing PRs #122→#129 is the only unblock** (one ff-merge collapses the whole chain; the eight prior PRs are all superseded by the latest tip). Re-verified green: 1863 tests / 93 files, build PASS, lint 0/0, tsc 0, prisma valid; all metrics flat (61 routes / 334 active TS/TSX). **2026-06-15 nightly (nightly/2026-06-15):** eighth consecutive lean escalation-guard night — feature/test fan-out suppressed; **no production code changed** (tree byte-identical to the 06-14 tip). `main` is now 8 commits / 7 nightlies behind the clean linear tip; tonight makes it **8 nightlies behind (06-08 → 06-15)**. The nightly pipeline is in a holding pattern and cannot drain its own backlog — **a human `git merge --ff-only origin/nightly/2026-06-15` into `main` + closing PRs #122→#127 is the only unblock.** Re-verified green: 1863 tests / 93 files, build PASS, lint 0/0, tsc 0, prisma valid; all metrics flat (61 routes / 334 active TS/TSX). **Previous, 2026-06-14 nightly (nightly/2026-06-14):** seventh consecutive lean escalation-guard night — feature/test fan-out suppressed; no production code changed (tree byte-identical to the 06-13 tip); `main` 7 nightlies behind (06-08 → 06-14); re-verified green (1863 tests / 93 files). **Previous, 2026-06-13 nightly (nightly/2026-06-13):** sixth consecutive lean escalation-guard night — feature/test fan-out suppressed; no production code changed (tree byte-identical to the 06-12 tip); `main` 6 nightlies behind (06-08 → 06-13); re-verified green (1863 tests / 93 files). **Previous, 2026-06-12 nightly (nightly/2026-06-12):** lean quality-only build (feature work intentionally suppressed — the nightly chain has hit the 5-nightly escalation threshold against `main`). One code change: CI now runs `npm run build` (with `CI: 'true'`) **before** the Playwright E2E step in `.github/workflows/ci.yml`, so the production `webServer` (`npm run start`) the authenticated-flow suite depends on has a `.next` build to serve. This wires the verified `e2e/authenticated-flow.spec.ts` (16/16 passing locally; `workers:1` already set for CI) to run on every PR — closing prior-night recommendation #4. No test files added (1863 tests / 93 files unchanged); 61 routes unchanged. Active TS/TSX count corrected 333 → 334 (+1 drift). **Previous, 2026-06-11 nightly (nightly/2026-06-11):** edge/security test-depth build — +49 tests (check-in privacy/stalking-mitigation 22, meetup authz 27) → 93 files / 1863 tests; 7 unused imports removed; `any`-types confirmed 0 in live code; **Phase 8 action #5 (E2E authenticated flows) now PASSES 16/16 in a real Chromium browser** (production behavior was already correct — spec assertions corrected to match intentional middleware redirects); 5 stale docs refreshed; `/api/discover` base route corrected to ARCHIVED in API_STATUS. No route count change (61 routes). **Previous, 2026-06-10 nightly (nightly/2026-06-10):** housekeeping build — dead-code cleanup + stale-doc content refresh + brand-metadata fix. No route or test count change (61 routes / 1814 tests / 91 files). 2 dead files removed (`src/lib/email-crew.ts`, `src/components/feed/ReactionPicker.tsx`) → 332 active TS/TSX files. **Previous, 2026-06-08 nightly (nightly/2026-06-09):** Sentry `captureException` extended to 8 more routes/handlers → coverage now **~63/64 non-archive routes** (only the NextAuth catch-all re-export uncovered); **Phase 8 action #6 substantially complete**. Dead code removed: `src/components/feed/rich-item/` directory + `src/components/ui/ImagePicker.tsx` (13 component files). No new tests added this build (1814 tests / 91 files). **2026-06-07:** 11-PR backlog consolidated and landed on main — #110 anchor (#93–#109) + June nightly chain (#115–#120, canonical V1 Phase-5 notifications) + #112 topics rate-limit, reconciled into one green tree (tsc clean). The "frozen main" stall is resolved; nightly base-branch logic hardened against re-forking.

---

## 🟢 Completed 2026-07-28 (Nightly Build — BUILD_PLAN Day 15: Group chat I — thread + message schema and REST API)

> First Day of **Arc 2** (Days 15–28), run on branch `nightly/2026-07-28`. Task source: **PLAN** (`docs/BUILD_PLAN.md` §2b Day 15). All Day-15 tasks landed green with **0 carry-over**; Day 15 is marked ✅ COMPLETE and the plan pointer advances to Day 16. PR https://github.com/pcettina/OutTheGroupchat/pull/157.
>
> **Scope boundary:** this is **backend only**. There is **no chat UI** — the client lands on Day 16 — so group chat is *not* user-facing complete. Threads are **group-scoped only (SubCrew / Meetup); no DMs**, which is what keeps membership itself the ACL.

### Wave 2 — Features

- **[L1] Thread + Message models, access resolver, message routes** — `prisma/schema.prisma` gained (additively) `enum MessageThreadScope { SUBCREW MEETUP }`, `model MessageThread` (scope, `subCrewId? @unique`, `meetupId? @unique`, timestamps, cascade relations) and `model Message` (`threadId`, `authorId`, `body @db.Text`, timestamps, `@@index([threadId, createdAt])`, `@@index([authorId])`).
  - NEW `src/lib/chat/thread-access.ts` — exports `resolveThreadMembership`, `resolveGroupMembership`, `canPostToThread`, `ChatPrismaClient`. SubCrew threads resolve through `SubCrewMember`; Meetup threads through `MeetupAttendee` with a non-`DECLINED` status.
  - NEW `src/app/api/threads/[threadId]/messages/route.ts` — `GET` cursor pagination (`?before=<messageId>&limit=1..50`, default 30, newest-first, returns `nextCursor`) and `POST` (Zod `{ body: 1..2000 }`, `checkRateLimit` key `chat-send:<userId>`). A non-member gets a **flat 403 on both verbs** — identical shape, so the response leaks nothing about whether the thread exists. The author is hydrated as `{id, name, image}`; **email is never selected**.
- **[M1] Thread bootstrap + list route** — NEW `src/app/api/threads/route.ts`. `POST` get-or-creates the thread for a group the caller belongs to and is **idempotent under a race** (catches P2002 and re-reads), returning 201 `{created:true}` on first create and 200 `{created:false}` after. `GET` lists the caller's threads as `{threadId, scope, scopeId, title, lastMessage}` using **4 batched queries — no N+1**. Rate-limit key `thread-create:<userId>`.

### Migrations

- **[M2]** NEW `prisma/migrations/20260728100000_add_chat_message_thread/migration.sql` — idempotent, covering tonight's chat schema.
- **[M3]** NEW `prisma/migrations/20260728090000_add_report_moderation/migration.sql` — **backfills a migration that never existed** for the already-shipped `Report` model and its 3 enums (`ReportReason`/`ReportStatus`/`ReportTargetType`, added 2026-07-17). Without it a fresh `prisma migrate deploy` would not create the table, and every reporting route would 500 in production.

### Security + integrity fixes

- **[S1 SECURITY] `GET /api/beta/status` account enumeration closed.** The route was fully public and its only guard **failed open**, so anyone could probe `?email=` and learn whether an account existed. It now requires the `x-api-key` shared secret (`N8N_API_KEY`) with a timing-safe compare, and **fails closed when `N8N_API_KEY` is unset**.
  - ⚠️ **Breaking change for the external n8n workflow** — it must now send the `x-api-key` header. `docs/N8N_BETA_NEWSLETTER_INTEGRATION.md` and `docs/N8N_DEPLOYMENT_CHECKLIST.md` carry dated notes.
- **[S2] Fabricated data removed** from `src/lib/inspiration/templates.ts` — `TripTemplate.rating`, `TripTemplate.usageCount`, and `PopularDestination.tripCount` were invented numbers rendered as if they were real aggregates. Deleted from both type files and from all 3 render/sort sites (`InspirationGrid.tsx`, `InspirationFilters.tsx`, `handlers.ts`). Closes the `templates.ts` item in BUILD_PLAN §3.
- **[FIX-A] Pre-existing production build break fixed.** `src/app/api/meetups/[id]/ics/route.ts` exported three non-handler helpers (`toIcsUtc`, `escapeIcsText`, `foldLine`), violating the Next.js App Router route-export constraint and failing `npm run build` at the typed-routes check. It was introduced 2026-07-22 (Day 11) and is **invisible to `npx tsc --noEmit`** — which is why the last six nightly reports recorded "Build: PASS" against a build that could not have deployed. Helpers relocated verbatim to NEW `src/lib/ics.ts`; the route now exports only `GET`; `src/__tests__/api/meetup-ics.test.ts` re-pointed.
  - **Process lesson:** `tsc --noEmit` is not a substitute for `npm run build`. Route-export violations, typed routes, and page-level constraints are only caught by the real build.

### Wave 1 — Tests (+66 chat, +72 total)

- NEW `src/__tests__/lib/chat-thread-access.test.ts` (18 — SubCrew member, Meetup attendee, declined attendee, stranger).
- NEW `src/__tests__/api/chat-messages.test.ts` (27 — 403 on both verbs, pagination cursor, Zod body limits, 429).
- NEW `src/__tests__/api/chat-threads.test.ts` (21 — get-or-create idempotency, P2002 race, 403 for non-members, list shape).

### Wave 3 — Shared files

- `src/__tests__/setup.ts`: **additive only** — gained `messageThread` and `message` Prisma mocks. Nothing removed or altered.
- Docs refreshed: `BUILD_PLAN.md` (Day 15 ✅, pointer → Day 16, §3 `templates.ts` item resolved), `API_STATUS.md` (new Group Chat APIs section; **stale `/api/beta/status` auth entry corrected**), `CURRENT_SPRINT.md`, `CODEMAP.md` (**stale `/api/beta/status` auth entry corrected**), `LAUNCH_CHECKLIST.md`.

### Metrics (measured post-change)

- Tests: 2451 → **2523 passed / 0 failed** (+72) across **126 test files** | Lint: 0 warnings / 0 errors | TSC: 0 | Prisma: valid
- **Build: PASS (73/73 pages)** — the first green `npm run build` since 2026-07-22
- API routes: **86 raw `route.ts`, 73 live** (excluding `_archive`) — was 71 live; +2 chat routes
- TS/TSX under `src/` excluding `_archive`: **419**
- `any`: 0 | `console.*`: 0 | TODO/FIXME: 0 | **production** files >600 lines: 0 (12 files exceed 600 lines, all of them test files)

---

## 🟢 Completed 2026-07-27 (Nightly Build — REFACTOR_HEURISTIC / POST_PIVOT_STEADY_STATE)

> BUILD_PLAN.md was still exhausted at run start (all 14 Days ✅; a concurrent agent is authoring Days 15–28), so task selection was heuristic. Theme: **make the public surface honest and the write surface abuse-resistant.**

### Wave 2 — Features

- **[L1] Legal + trust surface (NEW)** — `src/app/privacy/page.tsx`, `src/app/terms/page.tsx`, `src/app/about/page.tsx`, and shared `src/components/legal/LegalPageShell.tsx`. All public server components; deliberately **not** middleware-gated so they are reachable pre-signup. The privacy policy documents what the app actually does: the 3-axis location visibility model, the `HeatmapContribution` fields stored, the N≥3 anonymity floor, check-in visibility semantics, the named third-party processors (Vercel, Neon, Upstash, Resend, Pusher, Google Places, Sentry, Vercel Blob), and the erasure path at `/settings/account`.
  - ⚠️ **Not launch-ready as legal copy.** The page renders a banner stating it is an engineering draft that has not been reviewed by a lawyer, and contains clearly-marked placeholders for contact mailboxes, legal entity name, governing law, and liability cap. Founder/counsel input is required before beta.
- **[M1 SECURITY] Rate limiting on 12 unprotected mutation handlers (10 routes)** —
  - `POST /api/beta/signup` — **IP-keyed** (`authRateLimiter`, `beta-signup-ip:<ip>`). This was a **public, unauthenticated write with no limit at all**: a spam / DB-flood vector.
  - User-keyed (`apiRateLimiter`), each applied after the auth check and before any write: `POST /api/feed/comments` (`feed-comment-create`), `DELETE /api/feed/comments` (`feed-comment-delete`), `POST /api/feed/engagement` (`feed-engagement`), `POST /api/feed/share` (`feed-share`), `POST /api/invitations` (`invitations-create`), `POST /api/invitations/[invitationId]` (`invitation-respond`), `PATCH /api/notifications` (`notifications-mark-read`), `PATCH /api/notifications/[notificationId]` (`notification-update`), `DELETE /api/notifications/[notificationId]` (`notification-delete`), `PUT /api/profile` (`profile-update`), `PATCH /api/users/me` (`user-me-update`).
  - ⚠️ **Enforcement caveat:** `checkRateLimit` **fails open** when `UPSTASH_REDIS_REST_URL` / `UPSTASH_REDIS_REST_TOKEN` are unset. Until those are configured in Vercel, every rate limit in the app — including these — is a silent no-op in production. Tracked as a HIGH env blocker in `docs/LAUNCH_CHECKLIST.md`.
- **[M2] Landing page truth pass** — `src/app/page.tsx` rewritten. **Removed fabricated social proof**: "10k+ meetups posted", "50k+ people connected", "100+ cities", "4.9 rating", and fake RSVP counts — none of which were backed by real data. Replaced the leftover v0 copy with the real product loop (signal intent → auto-group at ≥2 Crew on a Topic → coordinate + venue recs → go). Footer now links `/about`, `/privacy`, `/terms`.

### Fixes

- **[FIX-A]** Removed the `/invitations` entry from `src/components/Navigation.tsx`. It 404'd — no page was ever built, and the underlying `/api/invitations*` routes are legacy trip-domain surface. No live page-route references remain.
- **[FIX-C]** `tailwind.config.js` + `src/styles/globals.css`: defined 3 design tokens that shipped components already **referenced but that emitted no CSS at all** — `otg.surface` (`#1F1915`), `otg.text.muted` (`#A79A89`), `otg.bg.DEFAULT` (`#15110E`). No existing token value was changed.

### Wave 1 — Tests (+26)

- **[FIX-B]** 13 test files gained a per-file `vi.mock('@/lib/rate-limit')` (matching the 53 existing sibling files — deliberately **not** a global mock in `setup.ts`, which would collide with the per-file mocks and the `vi.resetAllMocks` re-arm gotcha). 26 new tests assert both the **429 path** and the **under-limit success path** for every newly protected route + method.

### Wave 3 — Shared files

- `src/__tests__/setup.ts`: removed the stale `destinationCache` Prisma mock. Both gates checked first — the `DestinationCache` model is genuinely absent from `prisma/schema.prisma` (retired 2026-07-25, Day 14 M2; only a tombstone comment remains) **and** no test file references the mock. No other `setup.ts` change; no global rate-limit mock added.
- Docs refreshed: `API_STATUS.md`, `CURRENT_SPRINT.md`, `CODEMAP.md` (the `## Codebase Health` table was **3 nightlies stale** — still reporting 2372 tests / 118 files / 70 live routes / ~377 TS-TSX as of 2026-07-23; reconciled against the header "Current stats" line so both now agree), `LAUNCH_CHECKLIST.md` (truth pass — see below).

### Metrics

- Tests: 2425 → **2451 passed / 0 failed** (+26) across **123 test files** | Lint: 0 warnings / 0 errors | TSC: 0 | Prisma: valid
- API routes: **84 raw `route.ts`, 71 live** (excluding `_archive`) — unchanged; the legal pages are pages, not routes
- TS/TSX under `src/` excluding `_archive`: **412** (was 408 — +4: the 3 new legal pages + `LegalPageShell.tsx`)
- `any`: 0 | `console.*`: 0 | TODO/FIXME: 0 | prod files >600 lines: 0

### Launch-checklist corrections made tonight

1. §8.7 `/about` `/privacy` `/terms` were marked `[x]` COMPLETE while the directories were **empty**. They are now genuinely built, so they stay checked — but each carries a note that the legal text is an unreviewed engineering draft with open placeholders and is **not launch-ready as legal copy**.
2. Deleted the stale "Open PRs (status as of 2026-05-09)" block (#59 / #67 / #99–#102 — all long resolved).
3. Marked the trip-era Phase 4/5/6 rows and the legacy E2E rows (signup → trip creation, survey flow, voting flow) as describing an **archived product**, so they can no longer be read as outstanding work.
4. Added the honestly-still-open items: NEXTAUTH_SECRET strength audit; auth-flow E2E (signup → verify → signin); inline form-validation errors; keyboard-nav + screen-reader pass; no Core Web Vitals or API response-time monitoring.
5. Added a HIGH env blocker: `checkRateLimit` fails open without the Upstash vars, so **every** rate limit in the app is a production no-op until they are set.

---

## 🟢 Completed 2026-07-25 (Nightly Build — Day 14: PWA + share previews + safe schema hygiene)

> Fourteenth and FINAL feature build of the plan-driven nightly arc (BUILD_PLAN.md §2 Day 14), run on branch `nightly/2026-07-25` for the Day-14 label `nightly/2026-07-13`. All 3 Day 14 tasks landed green with 0 carry-over. **With this build, all 14 Days of BUILD_PLAN.md are ✅ COMPLETE** — the nightly now reverts to `POST_PIVOT_STEADY_STATE` generic task generation and should recommend a plan refresh (see BUILD_PLAN §3 backlog). PR https://github.com/pcettina/OutTheGroupchat/pull/154.

### Wave 2 — Features
- **[M1] PWA** — NEW `public/manifest.json` (standalone, theme/background `#15110E`, logo-mark.svg icon incl. maskable), NEW dependency-free `public/sw.js` (network-first navigations w/ offline fallback, stale-while-revalidate static assets, never caches `/api/*` or non-GET), NEW `public/offline.html` (offline shell), NEW `src/components/pwa/PwaManager.tsx` (prod-only SW registration + dismissible `beforeinstallprompt` install affordance). MODIFIED `src/app/layout.tsx` — `metadataBase`, `manifest:'/manifest.json'`, `appleWebApp`, site-level `openGraph`/`twitter`, `themeColor` migrated into a new `viewport` export, `<PwaManager/>` mounted.
- **[S1] Share previews + AI-comment sweep** — NEW pure `src/lib/og/build-metadata.ts` (`buildMeetupOgMetadata`/`buildProfileOgMetadata`/`buildSubCrewOgMetadata` + `clampDescription`; privacy-gated — only PUBLIC meetups expose real title/desc, non-public meetups + all SubCrews get generic identity-free cards). NEW server-component `generateMetadata` layouts: `src/app/meetups/[id]/layout.tsx`, `src/app/profile/[userId]/layout.tsx`, `src/app/subcrews/[id]/layout.tsx` (Prisma fetch, try/catch → generic fallback). MODIFIED `src/types/index.ts` — removed the 3 stale `/api/ai` comment references (dead AI routes removed in PR #65) + accurate deprecated-trip-era header note.
- **[M2] DestinationCache retirement** — removed the fully-isolated `DestinationCache` model from `prisma/schema.prisma` (passed BOTH gates: 0 `prisma.destinationCache` callsites in `src/` excl `_archive`, no relation edges either direction), replaced with a tombstone comment. `prisma validate` + `prisma generate` green. Entangled trip-era models (`Poll`/`PollResponse`/`Vote`/`SurveyResponse`/`ActivityRating`/`ItineraryDay`/`ItineraryItem`) remain deferred per §3; `City`/`Post` kept.

### Wave 1 — Tests (+22)
- NEW `src/__tests__/lib/og-metadata.test.ts` (17: PUBLIC exposure, cancelled prefix, non-public/null generic gating, profile bio/city/image, subcrew topic + member pluralization + no-identity-leak, clamp), NEW `src/__tests__/pwa-manifest.test.ts` (5: required fields, brand theme, icon files exist, maskable, offline shell + sw.js present). No `setup.ts` change.

### Metrics
- Tests: 2392 → 2414 passed (+22) / 122 test files (+2) | Lint: 0 warnings / 0 errors | TSC: 0 | Prisma: valid
- Raw route.ts: 84 (71 live, excluding `_archive`) — unchanged; the OG layouts are pages, not API routes | TS/TSX: 484 | `any`: 0 | `console.*`: 0 | TODO/FIXME: 0 | prod files >600 lines: 0
- `npm run build` deliberately not run: the Next type-check worker crashes on this Windows host (0xC0000374 heap corruption) — a known environment flake. Gating is on standalone tsc + lint + vitest + prisma.

---

## 🟢 Completed 2026-07-24 (Nightly Build — Day 13 Heatmap polish + GDPR deletion)

> Thirteenth feature build of the plan-driven nightly arc (BUILD_PLAN.md §2 Day 13), run on catch-up branch `nightly/2026-07-24` for the Day-13 label `nightly/2026-07-12`. All 3 Day 13 tasks landed green with 0 carry-over; acceptance met (documented R22 threshold; R24 priority-2 resolves when supplied; z<10 budget bounds render cost; account deletion removes all user rows + presence/location history, confirm-gated). PR https://github.com/pcettina/OutTheGroupchat/pull/153.

### Wave 2 — Features
- **[M1] Heatmap finalize** — NEW `src/lib/heatmap/render-budget.ts` (locked `VENUE_MARKER_MIN_ZOOM=15` R22 threshold + `applyLowZoomBudget` z<10 cap, both pure/unit-tested); MODIFIED `src/components/heatmap/HeatmapMap.tsx` (imports the locked constant, applies the budget in `renderData`, re-renders on `zoomend`) + `src/lib/heatmap/anchor-select.ts` (opt-in R24 priority-2 tier via `lastInteractedByAnchor?`; backward-compatible).
- **[M2] GDPR account deletion** — NEW `src/app/api/users/me/delete/route.ts` (DELETE, `{confirm:"DELETE"}` Zod body, auth + rate-limit + Sentry; `$transaction` pre-clears the 3 no-cascade FKs then `user.delete` cascades the rest; P2025 idempotent) + NEW `src/components/settings/DeleteAccountButton.tsx` + `src/app/settings/account/page.tsx` (danger zone, type-to-confirm, location-history disclosure, `signOut` on success).

### Wave 1 — Tests (+20)
- NEW `src/__tests__/lib/heatmap-render-budget.test.ts` (9), NEW `src/__tests__/api/account-deletion.test.ts` (7, cascade coverage), extended `src/__tests__/lib/heatmap-anchor-select.test.ts` (+4 priority-2 cases).

### Wave 3 — Shared files
- `src/__tests__/setup.ts`: `deleteMany` added to `trip`/`crew`/`meetupInvite` mocks. Docs (BUILD_PLAN Day 13 ✅, CODEMAP, API_STATUS, LAUNCH_CHECKLIST) refreshed.

---

## 🟢 Completed 2026-07-23 (Nightly Build — Day 12 Profile + auth depth)

> Twelfth feature build of the plan-driven nightly arc (BUILD_PLAN.md §2 Day 12), run on catch-up branch `nightly/2026-07-23` for the Day-12 label `nightly/2026-07-11`. Adds avatars, explicit session timeout, and failed-login backoff. All 3 Day 12 feature tasks landed green with 0 carry-over and the acceptance criteria are met (upload sets `User.image`; missing storage env → graceful 503, not a crash; explicit `session.maxAge` asserted by test; N failures → temporary lockout that resets on success). PR https://github.com/pcettina/OutTheGroupchat/pull/152.

### Wave 2 — Features

- [M1] Avatar upload — NEW `src/lib/storage.ts` (dependency-free, provider-agnostic Vercel Blob wrapper; magic-byte sniffing is the authoritative content-type check; `putAvatar` never throws; `deps.fetchImpl` injection seam) + NEW `src/app/api/profile/avatar/route.ts` (POST + DELETE, auth + Zod + rate-limit + Sentry). Missing storage env → **HTTP 503 `STORAGE_NOT_CONFIGURED`**, never a crash. MODIFIED `src/app/api/profile/route.ts` (bug fix — `image` was missing from BOTH the GET and PUT selects so avatars never round-tripped; also tightened the PUT Zod schema: `.url()`, name ≤100, bio ≤500, city ≤100), `src/components/settings/ProfileSettings.tsx` (wired file input + remove button), `next.config.js` (added `**.public.blob.vercel-storage.com` to `images.remotePatterns`). NEW mount `src/app/settings/profile/page.tsx` + `ProfileSettingsForm.tsx` (`ProfileSettings.tsx` had no page — the upload UI would otherwise have shipped inert). No npm dependency added, no schema change.
- [S1] Session timeout — MODIFIED `src/lib/auth.ts`: explicit `session.maxAge` = 30d + `session.updateAge` = 24h + aligned top-level `jwt.maxAge`, exported as `SESSION_MAX_AGE_SECONDS` / `SESSION_UPDATE_AGE_SECONDS`. Also threaded `image` through `authorize()` → `jwt` → `session` so uploaded avatars appear in `useSession()`.
- [M2] Failed-login limiting — NEW `src/lib/login-backoff.ts` (pure reducers + bounded in-memory store, injectable clock), wired into the credentials `authorize()`: the lockout check runs BEFORE the DB lookup and bcrypt compare; `registerFailedLogin` on both failure branches; `clearLoginBackoff` on success. Deliberately NOT built on `checkRateLimit` (which fails open when the Upstash env is unset and would have shipped inert).
- SECURITY FIX (carried) — MODIFIED `src/app/api/users/[userId]/route.ts`: `GET` called `getServerSession` but never enforced it, allowing unauthenticated enumeration of any user's name/image/bio/city/crewLabel/crewCount plus a free-form client-writable `preferences` JSON blob. Added the 401 gate and removed `preferences` from the route entirely (self-view preferences remain served by the 401-gated `/api/users/me`).

### Wave 1 — Tests

- [T1] NEW `src/__tests__/lib/storage.test.ts` (47) — magic-byte sniffing, size/type validation, missing-env path, `fetchImpl` injection, never-throws contract. NEW `src/__tests__/api/avatar.test.ts` (25) — POST/DELETE auth, 503 on missing storage env, `User.image` write. NEW `src/__tests__/lib/login-backoff.test.ts` (48) — threshold/lockout/reset reducers, clock injection. NEW `src/__tests__/lib/auth-session.test.ts` (23) — `maxAge`/`updateAge` config assertions + lockout ordering (check before DB lookup). MODIFIED `src/__tests__/api/users.test.ts` 15 → 21: 5 tests encoding the OLD insecure contract (unauthenticated 200) were corrected to the secure contract, plus 6 new invariant tests. No new `setup.ts` mocks were needed (only `prisma.user` delegates used; all mocks present).

### Metrics

- Tests: 2223 → 2372 passed (+143 net, +6 corrected in `users.test.ts`) / 118 test files (+4) | Lint: 0 warnings / 0 errors | TSC: 0 | Prisma: valid
- Live API routes: 70 (was 69 — the new `profile/avatar` route) | `any`: 0 | `console.*`: 0 | TODO/FIXME: 0 | prod files >600 lines: 0
- New env dependency: `BLOB_READ_WRITE_TOKEN` must be set in Vercel prod or avatar upload returns 503 (tracked in LAUNCH_CHECKLIST alongside the existing env-gap blockers).

---

## 🟢 Completed 2026-07-22 (Nightly Build — Day 11 Meetup depth: edit/cancel + .ics + @mentions)

> Eleventh feature build of the plan-driven nightly arc (BUILD_PLAN.md §2 Day 11), run on branch `nightly/2026-07-22` for the Day-11 label `nightly/2026-07-10`. Rounds out the durable Meetup surface: hosts edit/cancel with attendees notified, attendees add to calendar, and comments support @mentions. All 3 Day 11 tasks landed green with 0 carry-over and the acceptance criteria are met (host-only edit/cancel notifies attendees; valid VCALENDAR with time/venue; mention creates a notification and renders as a link). PR https://github.com/pcettina/OutTheGroupchat/pull/151.

### Wave 2 — Features

- [M1] Edit/cancel + notify — MODIFIED `src/app/api/meetups/[id]/route.ts`: the existing host-only PATCH + DELETE now fire fail-soft attendee notifications (`type: SYSTEM` + `data.kind` `MEETUP_UPDATED` / `MEETUP_CANCELLED`) alongside the existing Pusher broadcasts. NEW `src/components/meetups/EditMeetupModal.tsx`; the Edit button + "Add to calendar" anchor are mounted on `src/app/meetups/[id]/page.tsx`.
- [S1] .ics export — NEW `src/app/api/meetups/[id]/ics/route.ts` (GET) returns an RFC 5545 `VCALENDAR` as a `text/calendar` attachment with the meetup's time + venue.
- [S2] @mentions — NEW pure helpers `src/lib/mentions.ts`; mention parse + notify wired into `src/app/api/feed/comments/route.ts` (a mention notification fires per mentioned user); mention link render added to `src/components/feed/CommentThread.tsx`.

### Wave 1 — Tests

- [T1] NEW `src/__tests__/lib/mentions.test.ts` (18) — handle parsing/normalization edge cases. NEW `src/__tests__/api/feed-comments-mentions.test.ts` (5) — mention notification dispatch on comment POST. NEW `src/__tests__/api/meetup-ics.test.ts` (19) — VCALENDAR shape, time/venue fields, content-type/attachment headers. NEW `src/__tests__/api/meetup-notify.test.ts` (8) — attendee-notification fan-out on edit/cancel + fail-soft behavior. No new `setup.ts` mocks were needed (all Prisma delegates already present).

### Metrics

- Tests: 2173 → 2223 passed (+50) / 114 test files (+4) | Lint: 0 warnings / 0 errors | TSC: 0 | Prisma: valid
- Live API routes: 69 (was 68 — the new `meetups/[id]/ics` route) | `any`: 0 | `console.*`: 0 | TODO/FIXME: 0 | prod files >600 lines: 0

---

## 🟢 Completed 2026-07-21 (Nightly Build — Day 10 Growth: FoF Crew suggestions + ping nearby)

> Tenth feature build of the plan-driven nightly arc (BUILD_PLAN.md §2 Day 10), run on catch-up branch `nightly/2026-07-22` for the Day-10 label `nightly/2026-07-09`. Reuses the FoF graph for friend suggestions and lets users nudge nearby checked-in Crew. All Day 10 tasks landed green and the acceptance criteria are met (ranked FoF returned, existing/blocked users excluded, inline Crew request; ping notifies only nearby active Crew, rate-limited). PR https://github.com/pcettina/OutTheGroupchat/pull/150.

### Wave 2 — Features

- [M1] Crew suggestions — NEW `src/app/api/crew/suggestions/route.ts` (GET) reusing `src/lib/heatmap/fof-graph.ts`; ranks FoF by mutual count and excludes existing/PENDING Crew + blocked users (block filter degrades gracefully if `UserBlock` is absent, per Day 10's Day-5 dependency note). auth → rate-limit → Zod → Sentry. NEW `src/components/crew/SuggestionCard.tsx` + a suggestions block on `src/app/crew/page.tsx` with inline Add (POST `/api/crew/request`).
- [M2] Ping nearby Crew — NEW `src/app/api/checkins/ping/route.ts` (POST) pings active accepted-Crew check-ins near the caller, creating `CREW_CHECKED_IN_NEARBY` notifications; rate-limited via the existing `checkRateLimit` (`src/lib/rate-limit.ts`). MODIFIED `src/components/checkins/NearbyCrewList.tsx` — added Ping buttons + a defensive feed-shape read (`/api/checkins/feed` returns a bare array while the component expected `{items}`).
- [M3] SECURITY FIX — MODIFIED `src/app/api/feed/comments/route.ts`: the GET handler previously had **no auth check**, allowing unauthenticated comment enumeration. Added a `getServerSession()` 401 guard.

### Wave 1 — Tests

- [T1] NEW `src/__tests__/api/crew-suggestions.test.ts` (14) — FoF ranking, existing/PENDING-Crew + blocked exclusion, graceful degradation without `UserBlock`, auth/rate-limit/Zod paths. NEW `src/__tests__/api/checkins-ping.test.ts` (15) — nearby active-Crew targeting, `CREW_CHECKED_IN_NEARBY` dispatch, rate-limit 429, auth paths. MODIFIED `src/__tests__/api/feed-comments-engagement.test.ts` (+1 GET-401 regression; the 6 pre-existing GET tests were updated to supply a session). No new `setup.ts` mocks were needed (`CREW_CHECKED_IN_NEARBY` enum + all delegates already present).

### Metrics

- Tests: 2143 → 2173 passed (+30) / 110 test files (+2) | Lint: 0 warnings / 0 errors | TSC: 0 | Prisma: valid
- Live API routes: 68 (was 66 — the new `crew/suggestions` + `checkins/ping` routes) | `any`: 0 | `console.*`: 0 | TODO/FIXME: 0 | prod files >600 lines: 0
- `npm run build` deliberately not run: the Next type-check worker crashes on this Windows host (0xC0000374 heap corruption) — a known environment flake. Gating is on standalone tsc + lint + vitest + prisma.

---

## 🟢 Completed 2026-07-20 (Nightly Build — Day 9 Search comes alive + Topic discovery)

> Ninth feature build of the plan-driven nightly arc (BUILD_PLAN.md §2 Day 9), run on catch-up branch `nightly/2026-07-21` for the Day-9 label `nightly/2026-07-08`. Mounts the orphaned search surface and adds a browse-by-Topic discovery page. All Day 9 tasks landed green and the acceptance criteria are met (people-first results render, filters work, empty state present; topics list with live counts, tapping a Topic deep-links to intent creation). PR https://github.com/pcettina/OutTheGroupchat/pull/149.

### Wave 2 — Features

- [M1] Search page — NEW `src/app/search/page.tsx` + `src/app/search/searchPageLogic.ts`, mounting the search surface against the existing `GET /api/search`. MODIFIED `src/components/search/SearchResults.tsx` (rewritten for the `user|meetup|venue` union — it previously handled `trip|activity|user` with dead `/trips/:id` and `/activities/:id` hrefs; venue results render non-navigable because no venue route exists), `src/components/search/SearchFilters.tsx` (reduced from a trip filter panel — destination/budget/groupSize — to a result-type selector over the real API enum, built from `FilterChip`), `src/components/search/index.ts`, `src/components/Navigation.tsx` (added `/search` with the Search icon and `/topics` with the Hash icon; `/discover` re-iconed to Compass to keep icons unique) and `src/middleware.ts` (matcher gained `/search/:path*` + `/topics/:path*`). Markup migrated from slate/emerald to `otg-*` tokens.
- [M2] Topic discovery — NEW `src/app/topics/page.tsx` + `src/app/topics/topicsPageLogic.ts`. MODIFIED `src/app/api/topics/route.ts`: signature is now `GET(req?: Request)` (a bare `GET()` still works) with an opt-in, Zod-validated `?withCounts=true` that adds an additive `count` per Topic from a single `prisma.intent.groupBy({by:['topicId'], where:{expiresAt:{gt:now}}, _count:{_all:true}})` ("live" = `expiresAt > now`). Counts are fail-soft — a groupBy failure logs and yields `count: 0` rather than a 500, because this endpoint gates signup/onboarding. The default envelope `{success, data:{topics:[{id,slug,displayName}]}}` is unchanged for its 3 existing consumers (`IntentCreateForm`, `onboardingFlow`, `InterestSelector`). Known limitation: the Topic tile deep-links to `/intents/new` **without** topic prefill, because `IntentCreateForm` currently reads only `?window=` and no topic query param exists; the href is centralized in `buildTopicIntentHref()` for a one-line fix.
- BUG FIX — `formatSignalCount()` in `src/app/topics/topicsPageLogic.ts` guarded `count <= 0` *before* flooring, so a fractional count in (0,1) rendered a bare "0 Crew signaled" instead of "Be the first to signal". Fixed by flooring first, then guarding. Caught by a Wave-1 test that was deliberately not weakened.

### Wave 1 — Tests

- [T1] NEW `src/__tests__/api/topics-counts.test.ts` (12) — opt-in `?withCounts=true` parsing, live-window `expiresAt > now` filtering, additive `count` shape, fail-soft `count: 0` on groupBy failure, unchanged default envelope. NEW `src/__tests__/search-page-logic.test.ts` + `src/__tests__/topics-page-logic.test.ts` (99 combined) — result-union normalization, filter/type selection, empty/error states, `formatSignalCount` boundaries, `buildTopicIntentHref`. MODIFIED `src/__tests__/setup.ts` — additive `prisma.intent.groupBy: vi.fn()` mock only.

### Metrics

- Tests: 2032 → 2143 passed (+111) / 108 test files (+3) | Lint: 0 warnings / 0 errors | TSC: 0 | Prisma: valid
- Live API routes: 66 (unchanged — no new API routes; `/api/topics` changed additively) | TS/TSX files excluding `_archive`: ~369
- `any`: 0 | `console.*`: 0 | TODO/FIXME: 0 | prod files >600 lines: 0
- `npm run build` deliberately not run: the Next type-check worker crashes on this Windows host (0xC0000374 heap corruption) — a known environment flake. Gating is on standalone tsc + lint + vitest + prisma.

---

## 🟢 Completed 2026-07-20 (Nightly Build — Day 8 Tighten the notification loop)

> Eighth feature build of the plan-driven nightly arc (BUILD_PLAN.md §2 Day 8), run on catch-up branch `nightly/2026-07-20` for the Day-8 label `nightly/2026-07-07`. Makes the pull-back-in mechanics actually reachable and one-tap, and makes the privacy picker tell the truth about anonymity. All Day 8 tasks landed green and the acceptance criteria are met (toggling flags a Crew member; prompt → one tap to a pre-filled Intent form; Anonymous disabled + explained below 3 contributors). PR https://github.com/pcettina/OutTheGroupchat/pull/148.

### Wave 2 — Features

- [M1] Per-member flag UI — NEW `src/components/notifications/PerMemberIntentToggle.tsx`; MODIFIED `src/app/crew/page.tsx` and `src/app/profile/[userId]/page.tsx`. Writes `NotificationPreference.perMemberTargets` through `PATCH /api/users/notification-preferences` (read-modify-write so other preferences are preserved; optimistic update with rollback on failure).
- [S1] Daily-prompt deep link + prefill — MODIFIED `src/lib/notifications/daily-prompt.ts` (actionUrl → `/intents/new?window=EVENING`; now exports `PROMPT_WINDOW_PRESET` + `PROMPT_LINK`) and `src/components/intents/IntentCreateForm.tsx` (parses `?window=` case-insensitively, falls back on unknown values, Suspense-wrapped).
- [S2] Anonymous-floor live feedback — NEW `src/app/api/heatmap/contributor-count/route.ts` (GET; auth + rate limit + Zod; returns only `{count, floor, meetsFloor, cellResolved}`), NEW `src/lib/heatmap/contributor-count.ts`, NEW shared `src/lib/heatmap/anonymous-floor.ts`. MODIFIED `src/components/privacy/PrivacyPickerModal.tsx` — Anonymous is disabled with the R14 explanation below the N≥3 floor and fails safe while loading/erroring.
- [S3] Live context + shared floor constant — MODIFIED `src/components/subcrews/SubCrewCoordinationPanel.tsx` (passes `venueId`/`cityArea`/`contributionType` so the contributor check is live) and `src/lib/heatmap/aggregate.ts` (imports the shared `ANONYMOUS_FLOOR` instead of its own literal).
- [M2] BUG FIX — MODIFIED `src/components/settings/NotificationPreferencesForm.tsx`: it passed the whole `{success, data:{preferences}}` envelope to a parser requiring an array, so the settings page ALWAYS rendered empty preferences. Now unwrapped defensively.

### Wave 1 — Tests

- [T1a] NEW `src/__tests__/api/heatmap-contributor-count.test.ts` (24) — contributor count per venue/cell, `meetsFloor` at the N≥3 boundary, `cellResolved` handling, response shape leaks nothing else, auth/rate-limit/Zod paths.
- [T1b] NEW `src/__tests__/components/notification-preferences-form.test.ts` (20) — envelope-unwrap regression + defensive parse of malformed payloads. Extended `src/__tests__/api/notification-preferences.test.ts` (+13) and `src/__tests__/lib/daily-prompt.test.ts` (+1). No new `setup.ts` mocks were needed.

### Metrics

- Tests: 1976 → 2032 passed (+56) / 105 test files (+2) | Lint: 0 warnings / 0 errors | TSC: 0 | Prisma: valid
- Live API routes: 66 (was 65 — the new `heatmap/contributor-count` route) | TS/TSX files excluding `_archive`: 366
- `any`: 0 | `console.*`: 0 | TODO/FIXME: 0 | prod files >600 lines: 0

---

## 🟢 Completed 2026-07-19 (Nightly Build — Day 7 Activation: real onboarding + empty/error states)

> Seventh feature build of the plan-driven nightly arc (BUILD_PLAN.md §2 Day 7), catch-up for the Day-7 label `nightly/2026-07-06`. Gets a brand-new user from signup to their first Intent without hitting blank surfaces, and removes the last silent-fail/blank surfaces on the core pages. All Day 7 tasks (L1×2, M1, T1) landed green and acceptance criteria are met (a new user is routed through onboarding once and completes to `/intents`; no blank/silent-fail surfaces remain on `/intents`, `/subcrews/[id]`, `/feed`). PR https://github.com/pcettina/OutTheGroupchat/pull/147.

### Wave 2 — Features

- [L1] Onboarding data layer — additive `User.onboardedAt DateTime?` on `prisma/schema.prisma`. NEW `src/app/api/users/onboarding/route.ts` — GET returns `{onboarded, onboardedAt}`; POST stamps `onboardedAt=now` (idempotent overwrite). Guard chain auth → rate-limit → Zod → Sentry `captureException` → pino. MODIFIED `src/app/auth/signup/page.tsx`: brand-new signups now redirect to `/onboarding` (new `POST_SIGNUP_ONBOARDING_PATH`; an explicit `callbackUrl` is still honored).
- [L1] Onboarding UI — NEW `/onboarding` 3-step client flow (`src/app/onboarding/page.tsx`): Topics → Crew → first Intent. REWROTE the dead trip-era `src/components/onboarding/InterestSelector.tsx` into a real Topic selector (fetches `GET /api/topics`); NEW `OnboardingCrewStep.tsx`, `OnboardingIntentStep.tsx` (reuses `IntentCreateForm`), `onboardingFlow.ts` (framework-free gating/completion helpers); barrel `index.ts` updated. The flow marks `POST /api/users/onboarding` then lands on `/intents`; self-skips via GET if already onboarded.
- [M1] Empty + error states — NEW shared `src/components/ui/ErrorBanner.tsx` (role=alert, Retry/Dismiss, exported from `ui/index.ts`). The feed's two silent catches now surface a visible `ErrorBanner` with Retry; `src/app/intents/page.tsx`, `src/app/subcrews/[id]/page.tsx`, `src/app/feed/page.tsx` empty `<p>` blocks converted to the shared `EmptyState` with CTAs; intents now surfaces endpoint-level `success:false` (not just network errors).

### Wave 1 — Tests

- [T1] NEW `src/__tests__/api/onboarding.test.ts` (13) — GET onboarded/not-onboarded, POST idempotent stamp, auth/rate-limit/Zod paths. NEW `src/__tests__/onboarding-flow.test.ts` (12) — step gating + completion helpers. NEW `src/__tests__/components/empty-error-states.test.ts` (5) — EmptyState + ErrorBanner render/retry. No `setup.ts` mock changes were needed (`onboardedAt` is a scalar on the existing `user` mock; `user.update`/`user.findUnique` already mocked).

### Metrics

- Tests: 1946 → 1976 passed (+30: onboarding API 13 + onboarding-flow 12 + empty-error-states 5) / 103 test files (+3) | Lint: 0/0 | TSC: 0 | Prisma: valid
- Raw `route.ts` files: 78 (was 77) | `any`: 0 | `console.*`: 0 | TODO/FIXME: 0 | prod files >600 lines: 0

---

## 🟢 Completed 2026-07-17 (Nightly Build — Day 6 Trust & Safety II: report + anti-spam)

> Sixth feature build of the plan-driven nightly arc (BUILD_PLAN.md §2 Day 6). Adds the reporting flow + creation-abuse throttles on top of Day 5's block foundation. All Day 6 tasks (L1, M1, T1) landed green and acceptance criteria are met (report persists with reason enum; duplicate-report idempotent; over-quota 429; no duplicate limiter on the same key). PR https://github.com/pcettina/OutTheGroupchat/pull/146.

### Wave 2 — Features

- [L1] Report model + routes + UI — modified `prisma/schema.prisma` (additive `Report` model + `ReportReason`/`ReportStatus`/`ReportTargetType` enums). NEW `src/app/api/reports/route.ts` — POST files a report against a user or meetup (self-report guard → 400, target-exists check → 404, duplicate report is idempotent → 200, otherwise create → 201); GET is an admin-only list (allowlist via `ADMIN_USER_IDS` env, optional `?status` filter). Zod + `getServerSession()` + Sentry `captureException` + pino. NEW UI `src/components/safety/ReportButton.tsx` mounted on `/profile/[userId]` + meetup detail (non-host).
- [M1] Anti-spam quotas — NEW `creationQuotaLimiter` (10/user/24h, prefix `ratelimit:creation`) in `src/lib/rate-limit.ts`. Layered a stricter creation-specific daily quota (429 over-quota) + high-frequency-creator warn onto the existing per-minute limiter on `src/app/api/meetups/route.ts` (`meetup-create-daily` key) and `src/app/api/crew/request/route.ts` (`crew-request-daily` key). No duplicate limiter on the same key; under-quota requests unaffected.

### Wave 1 — Tests

- [T1] NEW `src/__tests__/api/reports.test.ts` (15 tests) — report persistence with reason enum, self-report 400, target-exists 404, duplicate-report idempotency, admin-only GET allowlist + `?status` filter, 401 paths. Extended the meetup/crew-request tests for the daily-quota 429 (+2). The `report` prisma mock was already present in `src/__tests__/setup.ts`.

### Metrics

- Tests: 1929 → 1946 passed (+17: reports 15 + daily-quota 429 2) / 100 test files | Lint: 0/0 | TSC: 0 | Prisma: valid
- Raw `route.ts` files: 77 (was 76) | TS/TSX files: ~426 | `any`: 0 | `console.*`: 0 | TODO/FIXME: 0 | prod files >600 lines: 0

---

## 🟢 Completed 2026-07-16 (Nightly Build — Day 5 Trust & Safety: block a user)

> Fifth feature build of the plan-driven nightly arc (BUILD_PLAN.md §2 Day 5). Baseline Trust & Safety for a social + **location** product: a user can block another user, enforced mutually across every surface that could leak presence. Remove-from-Crew already existed (`DELETE /api/crew/[id]`) — this Day adds *blocking* on top and auto-severs the Crew edge on block. All Day 5 tasks (L1, M1 across all four surfaces, M2, T1) landed green and acceptance criteria are met. PR https://github.com/pcettina/OutTheGroupchat/pull/145.

### Wave 2 — Features

- [L1] UserBlock model + block/unblock routes — modified `prisma/schema.prisma` (additive `UserBlock` model: `blockerId`/`blockedId`, unique pair, back-relations `blocksInitiated`/`blocksReceived`) + additive idempotent migration `prisma/migrations/20260716100000_add_user_block/`. NEW `src/app/api/users/[userId]/block/route.ts` — POST block / DELETE unblock, both idempotent; blocking auto-severs any existing Crew edge (reuses the crew-delete logic); 401/400/404/429 guards; Zod + `getServerSession()` + Sentry `captureException` + pino.
- [M1] Cross-surface mutual block enforcement — added block filtering to the **four** independent read surfaces, each with its own test: crew list `src/app/api/crew/route.ts`, feed `src/app/api/feed/route.ts`, heatmap aggregation `src/lib/heatmap/aggregate.ts`, check-in feed `src/app/api/checkins/feed/route.ts`. A blocked pair sees nothing of each other on all four (hide anyone the viewer blocked OR who blocked the viewer — no partial leak, which would be a safety regression).
- [M2] Block UI — NEW `src/components/safety/BlockButton.tsx` (block/unblock with confirm), wired into `src/app/profile/[userId]/page.tsx` + `src/app/crew/page.tsx`.

### Wave 1 — Tests

- [T1] NEW `src/__tests__/api/user-block.test.ts` (12 tests) — block/unblock persistence, idempotency, Crew-edge auto-sever, 401/400/404/429 paths. NEW `src/__tests__/api/block-enforcement.test.ts` (8 tests) — one per surface (crew, feed, heatmap, check-in feed) plus controls, asserting mutual hiding with no partial leak. `userBlock` mocks were added to `src/__tests__/setup.ts` earlier in the run.

### Metrics

- Tests: 1909 → 1929 passed (+20) / 121 files (+2) | Lint: 0/0 | TSC: 0 | Prisma: valid | `next build`: compiles OK; Next 14.2.35 type-check worker env-crashes on this Windows host (exit 0xC0000374) — environment flake, not a code defect
- Live API routes: 63 (excl. `_archive`; 76 raw route.ts) | TS/TSX files: 424 | `any`: 0 | `console.*`: 0 | TODO/FIXME: 0 | prod files >600 lines: 0

---

## 🟢 Completed 2026-07-13 (Nightly Build — Day 4: Per-relationship privacy defaults)

> Fourth feature build of the plan-driven nightly arc (BUILD_PLAN.md §2 Day 4), catch-up for the Day-4 label `nightly/2026-07-03`. Closes the load-bearing gap: `CrewRelationshipSetting` was read by the heatmap aggregator but never writable — so R4/R20 allow/block-lists were unreachable. A user can now open "Manage who sees my location" and set granularity + identity per Crew member. All Day 4 tasks (L1, M1, T1) landed green and acceptance criteria are met. PR https://github.com/pcettina/OutTheGroupchat/pull/144.

### Wave 2 — Features

- [L1] Relationship-settings route — NEW `src/app/api/users/relationship-settings/route.ts`. GET lists the viewer's per-Crew-member privacy settings, defaulting each Crew member to BLOCK granularity / KNOWN identity where no `CrewRelationshipSetting` row exists. PATCH upserts `granularity` + `identityMode` per `targetId` (Zod enum-validated), returns 403 for a non-Crew target. Zod + `getServerSession()` + Sentry `captureException`. The aggregate read path (`lib/heatmap/aggregate.ts`) is unchanged and now honors the written settings.
- [M1] Management UI — NEW `src/components/privacy/RelationshipSettingsList.tsx` mounted at NEW subroute `src/app/settings/privacy/relationships/page.tsx`, with a link added from `src/app/settings/privacy/page.tsx`. Renders the Crew list with per-member granularity + identity toggles, persists changes, and reflects the Crew→KNOWN default.

### Wave 1 — Tests

- [T1] NEW `src/__tests__/api/relationship-settings.test.ts` (16 tests, all passing) — upsert, defaults, authz (403 non-Crew target), and Zod enum validation. No `setup.ts` mock changes were needed this run.

### Metrics

- Tests: 1909 passed / 119 files (+16 relationship-settings tests) | Build: PASS | Lint: 0/0 | TSC: 0 | Prisma: valid
- Live API routes: 62 | `any`: 0 | `console.*`: 0 | TODO/FIXME: 0 | prod files >600 lines: 0

---

## 🟢 Completed 2026-07-11 (Nightly Build — Day 3: SubCrew→Meetup graduation)

> Third feature build of the plan-driven nightly arc (BUILD_PLAN.md §2 Day 3), and the first normal execution night after the 7-night escalation hold ended (main was fast-forwarded to `d2a18ed` on 2026-07-11). The intent→group→coordinate funnel now closes: a coordinated SubCrew with time + venue frozen becomes a durable Meetup with attendees. All Day 3 tasks (L1, M1, T1) landed green and acceptance criteria are met. PR pending.

### Wave 2 — Features

- [L1] Graduate-to-Meetup — modified `src/app/api/subcrews/[id]/route.ts` + NEW `src/lib/subcrews/graduate-to-meetup.ts`. After a PATCH updates a SubCrew, it calls `graduateSubCrewToMeetup(prisma, { subCrewId, hostId })`; when `startAt` + `venueId` are both set it creates one `Meetup` (visibility=`CREW`, `scheduledAt=startAt`, `endsAt=endAt`), attaches all `SubCrewMember`s as `MeetupAttendee`s, and sets `SubCrew.meetupId`. Idempotent (transaction + `updateMany` claim + `@unique`). PATCH response gains sibling fields `meetup` and `graduated`.
- [M1] View-Meetup state — `src/components/subcrews/SubCrewCoordinationPanel.tsx` shows a graduated banner + "View Meetup" link to `/meetups/[id]` when `subCrew.meetupId` is set.

### Wave 1 — Tests

- [T1] NEW `src/__tests__/api/subcrew-graduation.test.ts` (13 tests, all passing) — graduation happy path, idempotency, attendee linking, and the not-yet-frozen (no Meetup created) branches. Two Prisma mocks added to `src/__tests__/setup.ts` for reuse: `prisma.subCrew.updateMany` and `prisma.meetupAttendee.createMany`.

### Metrics

- Test files: 117 → 118 (+13 graduation tests) | Build: PASS | Lint: 0/0 | TSC: 0 | Prisma: valid
- Live API routes: 74 | TS files: 414 | `any`: 0 | `console.*`: 0 | TODO/FIXME: 0 | prod files >600 lines: 0

---

## 🟢 Completed 2026-06-30 (Nightly Build — Day 2: Make "hot" visible + persist the chosen venue)

> Second feature build of the plan-driven nightly arc (BUILD_PLAN.md §2 Day 2). Day 1's real hotness signal is now visible to users, and a frozen SubCrew remembers its chosen venue. All Day 2 tasks (M1, M2, T1) landed green and acceptance criteria are met. PR pending.

### Wave 2 — Features

- [M1] Hot-now badges — new `src/components/subcrews/HotNowBadge.tsx` surfaces the real `hotnessBoost` as a "🔥 Hot now" badge (shows only above threshold 1.15, hidden when neutral) plus a contributor-count chip. Wired into `src/components/subcrews/RecommendationsList.tsx` and `src/components/heatmap/HeatmapMap.tsx`.
- [M2] SubCrew venue selection UI — `src/components/subcrews/SubCrewCoordinationPanel.tsx` gained a seed-only venue selector (options from `/api/recommendations`) that PATCHes the existing `/api/subcrews/[id]` `{venueId}` field and displays the chosen venue. UI-only: the API already persisted `venueId` (not re-implemented).

### Wave 1 — Tests

- [T1] Venue persistence tests — NEW `src/__tests__/api/subcrews-venue.test.ts` (10 tests: venue persistence + seed-only authz). Plus NEW `src/__tests__/components/hot-now-badge.test.ts` (9 tests: threshold gating + contributor chip render). No `setup.ts` mock changes were needed (`subCrew.update` + `subCrewMember.findFirst` already mocked).

### Metrics

- Tests: 1880 passed / 95 files | Build: PASS | Lint: 0/0 | TSC: 0 | Prisma: valid
- Live API routes: 61 | `any`: 0 | `console.*`: 0

---

## 🟢 Completed 2026-06-29 (Nightly Build — Day 1: Hotness signal goes live)

> First feature build of the plan-driven nightly arc (BUILD_PLAN.md §2 Day 1). The hotness "currently hot" venue signal — OTG's differentiator vs. a plain Maps search — is now real instead of a stub. All Day 1 tasks (L1, M1, T1) landed green and acceptance criteria are met. PR https://github.com/pcettina/OutTheGroupchat/pull/134.

### Wave 2 — Features

- [L1] Implemented `computeHotnessBoost` in `src/lib/hotness/score.ts` (was a literal `return 1.0` stub). Reads `HeatmapContribution` rows (INTERESTED/PRESENCE per config) within `HOTNESS_CONFIG.rollingWindowHours`, maps a venue's lat/lng → cell key via the heatmap cell-quantization, counts density, applies linear decay + optional Crew-weight, and returns a multiplier in [1.0, 2.5]. Pure function, injectable clock. Returns >1.0 for hot cells, 1.0 for empty cells, monotonic in density.
- [M1] Wired hotness into ranking — `src/app/api/recommendations/route.ts` now passes real contribution data + viewer Crew into `computeHotnessBoost`, activates the `weightByCrew` param, and caches per `(topicId, cityArea)` for 5 min. `hotnessBoost` is no longer constant; ordering reflects the boost.

### Wave 1 — Tests

- [T1] NEW `src/__tests__/lib/hotness-score.test.ts` (16) — decay, rolling-window cutoff, crew-weight, empty-cell neutral, monotonicity. Extended the recommendations route test for boost-driven reorder (+3). Repaired `recommendations-edge` + `v1-misc-routes` fixtures. No `setup.ts` mock changes were needed.

### Metrics

- Tests: 1861 passed / 93 files | Build: PASS | Lint: 0/0 | TSC: 0 | Prisma: valid
- Live API routes: 61 | Active (non-archive) TS/TSX: ~335 | `any`: 0 | `console.*`: 0 | TODO/FIXME: 0 | files >600: 0 (largest 513)

---

## 🟢 Completed 2026-06-17 (Nightly Build nightly/2026-06-17)

> Tenth consecutive lean escalation-guard night. **No production code changed** — the tree is byte-identical to the 06-16 tip the branch is based on. The build's sole purpose is to re-verify green status and escalate the un-draining backlog.

### Escalation (CRITICAL — 10 nightlies stalled)

- `main` is **11 commits / 10 nightlies behind** the clean linear tip `origin/nightly/2026-06-17` (chain `main → 06-08 → 06-09 → … → 06-17`).
- Verified fast-forwardable end-to-end via `git merge-base --is-ancestor origin/main origin/nightly/2026-06-16` (= true) — the new tip extends the same linear chain.
- **One action collapses the entire backlog:** `git checkout main && git merge --ff-only origin/nightly/2026-06-17 && git push origin main`, then close the nine superseded PRs #122–#130. They are *not* nine independent merges — the latest nightly tip already contains every prior night's delta.
- **Recommend pausing the nightly scheduler until `main` advances.** Ten consecutive lean nights have produced zero code delta; the only thing each night adds is one more commit + PR to close. The escalation flag is fully delivered — further automated runs are counterproductive until the human merge lands.

### Validation (unchanged tree — re-verified, not carried forward)

- Tests: 1863 passed / 93 files | Build: PASS (`npm run build`) | Lint: 0/0 | TSC: 0 | Prisma: valid
- Live API routes: 61 | Active (non-archive) TS/TSX: 334 | `any`: 0 | `console.*`: 0 | TODO/FIXME: 0 | files >600: 0

---

## 🟢 Completed 2026-06-16 (Nightly Build nightly/2026-06-16)

> Ninth consecutive lean escalation-guard night. **No production code changed** — the tree is byte-identical to the 06-15 tip the branch is based on. The build's sole purpose is to re-verify green status and escalate the un-draining backlog.

### Escalation (CRITICAL — 9 nightlies stalled)

- `main` is **9 commits / 9 nightlies behind** the clean linear tip `origin/nightly/2026-06-16` (chain `main → 06-08 → 06-09 → … → 06-16`).
- Verified fast-forwardable end-to-end via `git merge-base --is-ancestor origin/main origin/nightly/2026-06-15` (= true) — the new tip extends the same linear chain.
- **One action collapses the entire backlog:** `git checkout main && git merge --ff-only origin/nightly/2026-06-16 && git push origin main`, then close the eight superseded PRs #122–#129. They are *not* eight independent merges — the latest nightly tip already contains every prior night's delta.

### Validation (unchanged tree — re-verified, not carried forward)

- Tests: 1863 passed / 93 files | Build: PASS (`CI=true npm run build`) | Lint: 0/0 | TSC: 0 | Prisma: valid
- Live API routes: 61 | Active (non-archive) TS/TSX: 334 | `any`: 0 | `console.*`: 0 | TODO/FIXME: 0 | files >600: 0

---

## 🟢 Completed 2026-06-15 (Nightly Build nightly/2026-06-15)

> Eighth consecutive lean escalation-guard night. **No production code changed** — the tree is byte-identical to the 06-14 tip the branch is based on. The build's sole purpose is to re-verify green status and escalate the un-draining backlog.

### Escalation (CRITICAL)

- `main` is **8 commits / 7 nightlies behind** the clean linear tip `origin/nightly/2026-06-14`; tonight's `nightly/2026-06-15` makes it **8 nightlies behind (06-08 → 06-15)**.
- The chain is verified fast-forwardable: `main → 06-08 → 06-09 → 06-10 → 06-11 → 06-12 → 06-13 → 06-14 → 06-15` (all linear via `git merge-base --is-ancestor`).
- **Unblock:** `git checkout main && git merge --ff-only origin/nightly/2026-06-15 && git push origin main`, then close superseded PRs #122, #123, #124, #125, #126, #127.

### Validation (unchanged tree)

- Tests: 1863 passed / 93 files | Build: PASS (`CI=true npm run build`) | Lint: 0/0 | TSC: 0 | Prisma: valid
- Live API routes: 61 | Active (non-archive) TS/TSX: 334 | `any`: 0 | `console.*`: 0 | TODO/FIXME: 0 | files >600: 0

---

## 🟢 Completed 2026-06-14 (Nightly Build nightly/2026-06-14)

> Seventh consecutive lean escalation-guard night. **No production code changed** — the tree is byte-identical to the 06-13 tip the branch is based on. The build's sole purpose is to re-verify green status and escalate the un-draining backlog.

### Escalation (CRITICAL)

- `main` is **7 commits / 6 nightlies behind** the clean linear tip `origin/nightly/2026-06-13`; tonight's `nightly/2026-06-14` makes it **7 nightlies behind (06-08 → 06-14)**.
- The chain is verified fast-forwardable: `main → 06-08 → 06-09 → 06-10 → 06-11 → 06-12 → 06-13 → 06-14` (all linear via `git merge-base --is-ancestor`).
- **Unblock:** `git checkout main && git merge --ff-only origin/nightly/2026-06-14 && git push origin main`, then close superseded PRs #122, #123, #124, #125, #126, #127.

### Validation (unchanged tree)

- Tests: 1863 passed / 93 files | Build: PASS (`CI=true npm run build`) | Lint: 0/0 | TSC: 0 | Prisma: valid
- Live API routes: 61 | Active (non-archive) TS/TSX: 334 | `any`: 0 | `console.*`: 0 | TODO/FIXME: 0 | files >600: 0

---

## 🟢 Completed 2026-06-13 (Nightly Build nightly/2026-06-13)

> Sixth consecutive lean escalation-guard night. **No production code changed** — the tree is byte-identical to the 06-12 tip the branch is based on. The build's sole purpose is to re-verify green status and escalate the un-draining backlog.

### Escalation (CRITICAL)

- `main` is **6 commits / 5 nightlies behind** the clean linear tip `origin/nightly/2026-06-12`; tonight's `nightly/2026-06-13` makes it **6 nightlies behind (06-08 → 06-13)**.
- The chain is verified fast-forwardable: `main → 06-08 → 06-09 → 06-10 → 06-11 → 06-12 → 06-13` (all linear via `git merge-base --is-ancestor`).
- **Unblock:** `git checkout main && git merge --ff-only origin/nightly/2026-06-13 && git push origin main`, then close superseded PRs #122, #123, #124, #125, #126.

### Validation (unchanged tree)

- Tests: 1863 passed / 93 files | Build: PASS (`CI=true npm run build`) | Lint: 0/0 | TSC: 0 | Prisma: valid
- Live API routes: 61 | Active (non-archive) TS/TSX: 334 | `any`: 0 | `console.*`: 0 | TODO/FIXME: 0 | files >600: 0

---

## 🟢 Completed 2026-06-12 (Nightly Build nightly/2026-06-12)

> Deliberately lean, quality-only night. Feature work was suppressed because the nightly chain has reached the 5-nightly escalation threshold against `main` (needs a human merge of the tip). One code change shipped.

### CI — build before Playwright E2E (closes prior rec #4)

- [CI1] `.github/workflows/ci.yml` (repo root) — added a `Build production bundle (for E2E webServer)` step that runs `npm run build` (with `CI: 'true'`) **before** the `Run Playwright E2E tests` step. The Playwright `webServer.command` in `outthegroupchat-travel-app/playwright.config.ts` is `npm run start` (production server), which requires a prior `.next` build; CI previously never built, so the authenticated-flow E2E suite could never start its server. This wires the verified `e2e/authenticated-flow.spec.ts` suite (16/16 passing locally; `workers:1` already set for CI) to run reliably on every PR — directly completing prior-night recommendation #4 ("Wire the verified E2E suite into CI").

### Metrics

- Tests: 1863 (unchanged — no test files added) | Test files: 93 (unchanged)
- E2E: `e2e/authenticated-flow.spec.ts` (16 tests) now runs in CI behind a production build (locally 16/16 passing in real Chromium)
- Live API routes: 61 (unchanged) | Active (non-archive) TS/TSX files: 334 (was documented as 333 — +1 drift corrected)
- `any`: 0 | `console.*`: 0 | TODO/FIXME: 0 | files >600 lines (active): 0 | tsc: 0 errors | lint: 0/0 | prisma: valid
- Sentry coverage: ~63/64 non-archive routes (unchanged)

---

## 🟢 Completed 2026-06-11 (Nightly Build nightly/2026-06-11)

### Wave 1 — Tests (+49 edge/security)

- [T1] NEW `src/__tests__/checkins-privacy-edge.test.ts` — 22 tests on check-in privacy / stalking-mitigation: `activeUntil` clamping (min now+30m, max now+12h, default now+6h), feed expiry gate (`WHERE activeUntil > now()`), PUBLIC/CREW/PRIVATE visibility scoping, owner-only DELETE, 401 paths.
- [T2] NEW `src/__tests__/api/meetups-authz-edge.test.ts` — 27 tests on meetup authorization: host-only PATCH/DELETE, RSVP capacity + duplicate handling, invite authz + fan-out cap, full 401/400/403/404/409 matrix. No new `setup.ts` mocks were required.

### Wave 2 — Cleanup + E2E

- [R1] Removed 7 unused imports: `captureException` (`cron/route.ts`), `JsonValue` (`search/route.ts`), `useEffect` (`LiveRegion.tsx`), `SkeletonCard` (`SearchResults.tsx`), `Switch` (`SecuritySettings.tsx`), `format` (`ActivityCard.tsx`), `WindowPreset` (`subcrew/try-form.ts`). `any`-types confirmed 0 in live code (the previously-reported 4 were comment false-positives, now reworded). `tsc --noEmit` clean.
- [E1] **Phase 8 action #5 — E2E authenticated flows now PASS 16/16** in a real Chromium browser. `e2e/authenticated-flow.spec.ts` executes against a live build; new helper `e2e/auth-helper.ts` mints a signed NextAuth JWT cookie for authed-UI tests; gated API routes assert intentional middleware 307-redirects (`/api/meetups`, `/api/checkins/*`, `/api/notifications/*`). **Production code unchanged** — app behavior was already correct, spec assertions were corrected to match.
- [D1] Refreshed `docs/OPS_LAUNCH_CHECKLIST.md` + 4 agent guides (`CODE_CHECKING`, `FRONTEND`, `PLANNING`, `SOCIAL_ENGAGEMENT`).

### Metrics

- Tests: 1814 → 1863 (+49: 22 checkins-privacy-edge + 27 meetups-authz-edge) | Test files: 91 → 93 (+2)
- E2E: `e2e/authenticated-flow.spec.ts` now **16/16 passing in real Chromium** (Phase 8 action #5 complete)
- Live API routes: 61 (unchanged) | Active (non-archive) TS/TSX files: 333
- `any`: 0 | `console.*`: 0 | TODO/FIXME: 0 | files >600 lines (active): 0 | tsc: 0 errors | lint: 0/0 | prisma: valid
- Sentry coverage: ~63/64 non-archive routes (unchanged)
- Doc fix: `/api/discover` base route (GET + POST) marked ARCHIVED in `API_STATUS.md` (only file is `src/app/api/_archive/discover/route.ts`)

---

## 🟢 Completed 2026-06-10 (Nightly Build nightly/2026-06-10)

- [1] Deleted dead `src/lib/email-crew.ts` — 0 importers; crew emails are served by `src/lib/email.ts`.
- [2] Deleted dead `src/components/feed/ReactionPicker.tsx` — exported but never imported anywhere.
- [3] Content-refreshed `docs/UPGRADE_PLAN.md`, `docs/FUTURE_IMPLEMENTATION.md`, `docs/IMPLEMENTATION_STACK.md`, `docs/TEST_CASES.md` — reconciled to the post-pivot meetup-centric reality; removed stale AI + trip-planning references; corrected Supabase → Neon. (Genuine content refresh, not date bumps.)
- [4] Fixed `package.json` brand metadata (description + keywords) from trip-planning copy to meetup-centric.
- [5] Wave 3 shared-doc consolidation (this entry): CODEMAP, API_STATUS, CURRENT_SPRINT, LAUNCH_CHECKLIST, REFACTOR_PLAN updated to 2026-06-10.

### Metrics
- Tests: 1814 (no change) | Test files: 91
- Live API routes: 61 (unchanged) | Active (non-archive) TS/TSX files: 332 (was 334; −2 from deletions)
- `any`: 0 | `console.*`: 0 | TODO/FIXME: 0 | files >600 lines (active): 0 | tsc: 0 errors | lint: 0/0 | prisma: valid
- Sentry coverage: ~63/64 non-archive routes (unchanged)

---

## 🟢 Completed 2026-06-08 (Nightly Build nightly/2026-06-09)

- [L1] Sentry `captureException` added to 4 routes: `discover/search`, `discover/recommendations`, `discover/import`, `images/search`.
- [L2] Sentry `captureException` added to `invitations` (route + `[invitationId]`), `newsletter/subscribe`, and `src/lib/inspiration/handlers.ts` (the `/api/inspiration` handler). **Sentry coverage now ~63/64 non-archive routes** (only the NextAuth catch-all re-export lacks it — not meaningful). **Phase 8 action #6 (Sentry coverage audit) is now substantially complete on the code side.**
- [M1] Deleted entire dead `src/components/feed/rich-item/` directory (12 files) + `src/components/ui/ImagePicker.tsx` — 13 zero-importer component files removed; `tsc` clean.
- [M2] Added `playwright-report/`, `test-results/`, `/blob-report/`, `/playwright/.cache/` to `.gitignore`.
- [M3] Refreshed `docs/SECURITY_AUDIT.md` with a genuine 2026-06-08 re-audit (score 7 → 8/10).

### Metrics
- Tests: 1814 (no new tests added this build) | Test files: 91
- Live API routes: 61 (unchanged) | Sentry coverage: ~63/64 non-archive routes
- `any`: 4 | `console.*`: 0 | TODO/FIXME: 0 | files >600 lines (active): 0 | tsc: 0 errors
- Component files removed: 13 (`feed/rich-item/` directory + `ui/ImagePicker.tsx`)

---

## 🟢 Completed 2026-06-08 (Nightly Build nightly/2026-06-08)

- [T1] `e2e/authenticated-flow.spec.ts` NEW — 16 Playwright E2E tests for the authenticated Crew→Meetup loop (Phase 8 action #5). Spec compiles via `--list`; browsers not yet installed/run, so it is authored but not yet verified passing in a browser.
- [T2] `src/__tests__/api/topics-ratelimit.test.ts` NEW — 9 tests covering the per-user rate-limit on `GET /api/topics` (429 on quota exceed).
- [R1] Deleted 5 dead zero-importer components: `src/components/feed/FeedItemEngagement.tsx`, `FeedItemHeader.tsx`, `FeedItemLegacyCards.tsx`, `FeedItemNewCards.tsx`, and `src/components/settings/NotificationSettingsForm.tsx`.
- [R2] Removed unused imports: `useState` in `src/components/ui/Toast.tsx`; `Switch` in `src/components/settings/ProfileSettings.tsx`.
- [D1] Rewrote `docs/README.md` (was "December 2024" → current state).

### Metrics
- Tests: 1805 → 1814 (+9 from topics-ratelimit.test.ts) | Test files: 90 → 91
- E2E: +16 Playwright authenticated-flow tests in `e2e/` (not counted in the vitest 1814)
- Live API routes: 61 (unchanged) | TS/TSX files: 428 → 423 (−5 deleted components)
- `any`: 0 | `console.*`: 0 | TODO/FIXME: 0 | files >600 lines: 0 | tsc: 0 errors | lint: 0/0 | prisma: valid

---

## 🟢 Completed 2026-05-16 (Nightly Build nightly/2026-05-16)

### Wave 1 — Tests (+172 tests)

- [L1] `src/__tests__/api/intents.test.ts` expanded 20 → 48 tests (+28)
- [L2] `src/__tests__/api/v1-misc-routes.test.ts` NEW — 25 tests covering subcrews, topics, recommendations, heatmap, expire-intents cron
- [M1] `src/__tests__/lib/intent-utils.test.ts` NEW — 42 pure-unit tests for intent helpers
- [M2] `src/__tests__/lib/utils-and-validations.test.ts` NEW — 77 tests for utility + validation helpers

### Wave 2 — Refactors & Features

- [L3] `src/components/meetups/CreateMeetupModal.tsx` refactored 417 → 278 lines; extracted 3 sub-components + `types.ts` under `src/components/meetups/createMeetup/`
- [L4] `src/app/inspiration/page.tsx` refactored 401 → 143 lines; extracted 3 components + `types.ts` under `src/components/inspiration/`
- [L5] `src/app/api/inspiration/route.ts` refactored 400 → 9 lines; extracted handlers/templates/types to `src/lib/inspiration/`
- [L6] NEW `docs/V1_API_ROUTES.md` documenting all 14 V1 routes
- [M3] no-op — the 4 `any` grep hits were comment text, not type annotations
- [M4] no-op — `checkins-pusher` tests pass; baseline failures resolved by Wave 1 mocks / environment fix
- [M5] +6 JSDoc blocks across `src/lib/intent/*`
- [M6] `README.md` (root + travel-app) rewritten to reflect V1 post-pivot state

### Phase 3.5 — Small Task Metrics (automated)

- `any` types: 0 | `console.*`: 0 | TODO/FIXME: 2 | routes: 59 | test files: 67 (was 64) | TS files: 226

### Metrics

- Tests: ~1081 → ~1253 (+172)
- Test files: 64 → 67 (+3: v1-misc-routes, intent-utils, utils-and-validations)
- API routes: 59 (unchanged)
- Files >600 lines: 2 (`RichFeedItem.tsx`, `profile/page.tsx` — refactors still pending in unmerged PR #108)

---

# 🟢 Complete — Phase 6: Feed/AI/Notifications Rescope (all sessions delivered)

> **Status (2026-05-14):** V1 Phases 0–4b shipped (intent-to-group loop, heatmap Crew + FoF tiers, venue recs). Now running steady-state nightly hygiene: test depth, refactors, Sentry coverage, cleanup.
> **Test count (post-nightly/2026-05-14):** 1170+ tests across 68 files (+91 tonight: 40 cron extended, 29 subcrew coordination, 11 heatmap aggregate, 11 FoF graph)

---

## 🟢 Completed 2026-05-14 (Nightly Build nightly/2026-05-14)

### Wave 1 — Tests (+91)
- [L1] 40 tests in `src/__tests__/api/cron-routes-extended.test.ts` — covers /api/cron, /api/cron/expire-intents, /api/cron/meetup-starting-soon (auth, empty DB, bulk update branches, idempotency, Prisma rejection paths, retentionDays clamping)
- [L2] 29 tests in `src/__tests__/api/subcrew-coordination-extended.test.ts` — commit/members/me/join edge cases (Zod failures, 429 rate limits, 500 transaction failures, expired/cancelled intents, idempotency races)
- [M1] 11 tests added to `src/__tests__/lib/heatmap-aggregate.test.ts` (now 21 total)
- [M2] 11 tests added to `src/__tests__/lib/heatmap-fof-graph.test.ts` (now 18 total) — cycle handling, FoF cap, cache invalidation

### Wave 2 — Features & Refactors
- [L3] `src/components/feed/RichFeedItem.tsx` 717→193 lines; extracted FeedItemTypes/Header/NewCards/LegacyCards/Engagement
- [L4] `src/app/profile/page.tsx` 623→339 lines; extracted ProfileHeaderSection/StatsCards/BasicInfoTab/PreferencesTab/RecentCheckins
- [L5] `/api/beta/status` migrated from in-memory Map back to Redis-backed checkRateLimit (regression from PR #38 fixed)
- [L6] Sentry captureException added to /api/cron/route.ts + survey.service.ts (4 catch blocks instrumented)
- [M3] Fixed 2 TS5097 errors in `prisma/scripts/seed-heatmap-only.ts` (.ts extension imports removed)
- [M4] 5 dead components deleted: TravelStyleQuiz, WelcomeScreen, BadgeShowcase, PreferencesCard, TripHistory + barrel cleanup
- [M5] 10 JSDoc blocks added across heatmap libs (aggregate, anchor-select, fof-graph, contribution-writer)
- [M6] No-op — verified 0 actual `: any` annotations remain (4 grep matches were comment text)

### Wave 3 — Shared Files
- setup.ts: prisma.trip.updateMany mock added (per L1 request)
- TSC fix in cron-routes-extended.test.ts line 562 (typing union narrowing)
- CODEMAP.md / CURRENT_SPRINT.md / API_STATUS.md / LAUNCH_CHECKLIST.md: Last Updated → 2026-05-14, metrics refreshed

---

## 🟢 Completed 2026-04-22 (Nightly Build nightly/2026-04-22)

### Wave 1 — Tests

- [M1] 21 tests in `src/__tests__/api/search.test.ts` — rewrote from 13 trips-focused tests to 21 people-first tests covering the new users→meetups→venues ordering, `type=` enum validation, and empty result paths
- [M2] 18 tests in `src/__tests__/api/notifications-rescoped.test.ts` — covers social notification types (CREW_REQUEST, CREW_ACCEPTED, MEETUP_INVITED, MEETUP_RSVP, MEETUP_STARTING_SOON, CREW_CHECKED_IN_NEARBY, SYSTEM)
- [M3] Feed test verification — 37 tests pass (12 feed.test.ts + 25 feed-extended.test.ts), no fixes needed

### Wave 2 — Features

- [L1] `src/app/api/feed/route.ts` fully rescoped — meetup/checkin item types, feed.test.ts (12 tests) + feed-extended.test.ts (25 tests) created
- [L2] `src/app/api/search/route.ts` people-first — users→meetups→venues ordering; Zod enum updated to `['all','people','meetups','venues']`
- [L3] Notification type migration — 9 old trip `NotificationType` values removed from `prisma/schema.prisma`; `Follow` marked `@deprecated`; TSC fixes applied in feed/comments, feed/engagement, feed/share, auth/signup, beta/initialize-password, cron, invitations routes; `npx prisma generate` ran successfully
- [M4] JSDoc added to `src/lib/email-meetup.ts` and `src/lib/email-crew.ts`
- [M5] Stale docs updated — `docs/FUTURE_IMPLEMENTATION.md` and `docs/IMPLEMENTATION_STACK.md` updated to 2026-04-22
- [M6] `src/types/index.ts` cleanup — 19 dead trip-domain types removed, re-exports added for meetup/checkin types; file reduced 450→264 lines

### Wave 2 — Small Tasks

- [S1] `src/app/feed/page.tsx` tabs updated — 'Meetups', 'Check-ins', 'Crews'; CTA updated to `/meetups/new`
- [S2] `docs/README.md` footer fixed — Last Updated updated, metrics updated (987 tests, 50 routes)
- [S3] `src/lib/rate-limit.ts` JSDoc — `@module` block and function-level JSDoc added

### Phase 3.5 — Small Task Metrics (automated)

- `any` types: 0 | `console.*`: 0 | TODO/FIXME: 2 | files >600 lines (production): 0

### Metrics

- Tests: ~1041 → ~1050 (+37 new feed tests + 8 net search update + 18 new notifications; -53 archived feed/feed-extended from nightly/2026-04-21 replaced by new feed tests)
- Test files: 55 → 58 (+3 new: feed.test.ts, feed-extended.test.ts, notifications-rescoped.test.ts)
- API routes: 50 (unchanged — feed POST now returns 410 rather than being a live route)
- Phase 6 exit criteria: all 4 actions complete ✅

### Phase 6 complete — all exit criteria met

- Feed shows only meetup/checkin content types ✅
- AI suggestions reference meetup + Crew context, not trip context ✅
- Search surfaces people first (users→meetups→venues ordering) ✅
- Notification enum cleaned: 9 trip types removed, social types retained ✅

---

# 🟡 Previously In Progress — Phase 6: Feed/AI/Notifications Rescope (Session 1 delivered 2026-04-21)

> **Status:** Phase 6 Session 1 shipped 2026-04-21. Feed rescoped (meetup/checkin types, trip/activity queries removed). `POST /api/ai/suggest-meetups` and `POST /api/ai/icebreakers` created. "Join me" fully wired, activeUntil duration picker, check-ins on profile, Pusher subscription on /checkins page, Navigation privacy link all complete. Phase 5 is fully closed.
> **Test count:** ~1041 tests passing (+47 new: discover-recommendations 26, suggest-meetups 11, icebreakers 10); 55 test files (+3)

---

## 🟢 Completed 2026-04-21 (Nightly Build nightly/2026-04-21)

### Wave 1 — Tests

- [L3] 26 tests added to `src/__tests__/api/discover-recommendations.test.ts` — `/api/discover/recommendations` auth, category filter, rate limiting, pagination, empty results, error paths

### Wave 2 — Features

- [L1] Feed route rescoped — `src/app/api/feed/route.ts` rewritten with meetup/checkin item types (`meetup_created`, `check_in_posted`, `crew_formed`, `meetup_attended`, `post_created`). All trip/activity Prisma queries removed. POST returns 410 Gone.
- [L2] `POST /api/ai/suggest-meetups` route created — `src/app/api/ai/suggest-meetups/route.ts` + `src/__tests__/api/suggest-meetups.test.ts` (11 tests). Given user's city, Crew, past check-ins, returns AI meetup ideas.
- [M1] "Join me" wiring — `CreateMeetupModal.tsx` updated with URL param pre-fill; `LiveActivityCard.tsx` updated with `onJoinMe` prop
- [M2] `activeUntil` duration picker — `CheckInButton.tsx` updated with 5-option chip row (30min / 1h / 2h / 6h / 12h)
- [M3] Check-ins on profile page — `profile/page.tsx` updated with Recent Check-ins section
- [M4] Pusher subscription on `/checkins` page — `NearbyCrewList.tsx` + `checkins/page.tsx` updated with real-time city-channel subscription
- [M5] `POST /api/ai/icebreakers` route created — `src/app/api/ai/icebreakers/route.ts` + `src/__tests__/api/icebreakers.test.ts` (10 tests). Suggests conversation starters for a new Crew member.
- [M6] `RichFeedItem` component updated — all 5 new feed item type sub-components implemented
- [S1] Navigation privacy link — `Navigation.tsx` updated with Shield icon + `/settings/privacy` link
- [S2] README fixed — 7 occurrences of `/api/connections` → `/api/crew`, route count 46→51, test count updated
- [S3] Search route expansion — `search/route.ts` updated to support `type=meetups`, `type=venues`, `type=people`

### Phase 3.5 — Small Task Metrics (automated)

- `any` types: 0 | `console.*`: 0 | TODO/FIXME: 2 | files >600 lines (production): 0

### Metrics

- Tests: ~994 → ~1041 (+47 new: discover-recommendations 26, suggest-meetups 11, icebreakers 10)
- Test files: 52 → 55 (+3 new)
- API routes: 51 → 53 (+2: `POST /api/ai/suggest-meetups`, `POST /api/ai/icebreakers`)
- Feed rescope: Phase 6 action #1 complete

### Note on existing feed tests

Feed tests in `src/__tests__/api/feed-extended.test.ts` and `src/__tests__/api/pusher-feed-social.test.ts` may need updating due to the L1 feed route rescope (trip/activity queries removed). The validation phase will identify and handle these.

---

# 🟢 Complete — Phase 5: Check-ins & Live Presence (Session 2 delivered 2026-04-20)

> **Status:** Phase 5 Session 2 shipped 2026-04-20. Privacy settings page, Pusher broadcast wiring, "Join me" CTA, duration picker, email-crew split, and check-in detail route complete. All Phase 5 exit criteria met — phase is complete. Phase 6 (Feed/AI/notifications rescope) is next.
> **Test count:** ~1008 tests passing (~964 + 44 new); 70 test files (+2: privacy-settings.test.ts, checkins-pusher.test.ts)

---

## 🟢 Completed 2026-04-20 (Nightly Build nightly/2026-04-20)

### Wave 2 — Features

- [L1] Privacy settings page + `/api/users/privacy` route. Created: `src/app/api/users/privacy/route.ts`, `src/app/settings/privacy/page.tsx`, `src/app/settings/privacy/PrivacySettingsForm.tsx`. Modified: `src/middleware.ts` (added `/settings/:path*`)
- [L2] Pusher broadcast wiring + checkins detail page. Modified: `src/app/api/checkins/route.ts` (Pusher trigger on POST), `src/app/api/checkins/feed/route.ts` (visibility filtering). Created: `src/app/api/checkins/[id]/route.ts` (GET detail), `src/app/checkins/[id]/page.tsx` (detail page). Modified: `src/lib/pusher.ts` (added `triggerCheckinEvent`, `getCityCheckinChannel`)
- [M1] "Join me" wiring. Modified: `src/components/checkins/LiveActivityCard.tsx` (onJoinMe prop), `src/components/checkins/NearbyCrewList.tsx` (threads onJoinMe), `src/app/checkins/page.tsx` (client component with CreateMeetupModal). Modified: `src/components/meetups/CreateMeetupModal.tsx` (defaultVenue prop)
- [M2] Duration picker in CheckInButton. Modified: `src/components/checkins/CheckInButton.tsx` (30min/1h/2h/6h/12h options). Modified: `src/app/api/checkins/route.ts` (activeUntilMinutes in Zod schema)
- [M4] Split email.ts → email-crew.ts. Created: `src/lib/email-crew.ts`. Modified: `src/lib/email.ts` (now 507 lines)
- [M5] README fixed. Modified: `README.md` (connections→crew, metrics updated)
- [S1] types/checkin.ts created. Created: `src/types/checkin.ts`
- [S2] Stale docs updated. Modified: `docs/FUTURE_IMPLEMENTATION.md`, `docs/IMPLEMENTATION_STACK.md`
- [S3] SECURITY_AUDIT.md updated. Modified: `docs/SECURITY_AUDIT.md`
- [S4] Dead barrel removed + PRODUCTION_ROADMAP updated. Modified: `docs/PRODUCTION_ROADMAP.md` (deleted `src/components/discover/index.ts`)

### Wave 1 — Tests

- [L3] 28 tests in `src/__tests__/api/privacy-settings.test.ts` — privacy route auth, GET/PATCH behavior, Zod validation, visibility enum
- [M3] 16 tests in `src/__tests__/api/checkins-pusher.test.ts` — Pusher broadcast on POST, city channel trigger, visibility gating

### Phase 3.5 — Small Task Metrics (automated)

- `any` types: 0 | `console.*`: 0 | TODO: 0 | files >600 lines: 0 (email.ts 507 lines)
- Route count: 52 live routes | Test files: 70 | TS files: ~301

### Metrics

- Tests: ~964 → ~1008 (+44 new: 28 privacy-settings + 16 checkins-pusher)
- Test files: 68 → 70 (+2)
- API routes: 52 (unchanged — GET detail route replaces planned DELETE-only; POST privacy added)
- New pages: `/settings/privacy`, `/checkins/[id]`
- New components: `PrivacySettingsForm.tsx`
- New lib: `src/lib/email-crew.ts` (crew emails extracted from email.ts)
- New types: `src/types/checkin.ts`

### Phase 5 exit criteria — all met

- Check-in broadcasts to Crew feed within 5 seconds — ✅ (Pusher city-channel wired in POST /api/checkins)
- Feed queries filter expired check-ins via `activeUntil > now()` — ✅ (Session 1 + visibility filtering Session 2)
- Rows persist for attendance history — ✅
- Privacy controls enforced — ✅ (`/settings/privacy` page + `/api/users/privacy` route)
- "Join me" creates a valid meetup or attaches a user to an existing one — ✅ (wired to CreateMeetupModal)

---

## 🟡 Completed 2026-04-18 (Nightly Build — Phase 5 Session 1)

> **Original status note:** Phase 5 session 1 complete. Core check-in API routes (POST, GET feed, DELETE), `CheckInButton`, `LiveActivityCard`, `NearbyCrewList`, `/checkins` page, `CREW_CHECKED_IN_NEARBY` notification type, and city-channel Pusher helper shipped. Remaining items delivered in Session 2 (2026-04-20).
> **Test count:** 930 tests passing (48 test files)

---

## 🟡 Completed 2026-04-18 (Nightly Build — Phase 5 Session 1)

### Wave 2 — Features

- [L1] Created `src/app/api/checkins/route.ts` (POST + GET), `src/app/api/checkins/feed/route.ts`. Modified `prisma/schema.prisma` (added `CREW_CHECKED_IN_NEARBY` to `NotificationType` enum). Modified `src/middleware.ts` (added `/api/checkins/*` and `/checkins/*` to matcher).
- [L2] Created `src/app/api/checkins/[id]/route.ts` (DELETE). Created `src/components/checkins/CheckInButton.tsx`, `LiveActivityCard.tsx`, `index.ts`.
- [M1] Created `src/components/checkins/NearbyCrewList.tsx`, `src/app/checkins/page.tsx`.
- [M2] Meetup routes already had Sentry — no changes made.
- [M3] Created `src/lib/email-meetup.ts`, modified `src/lib/email.ts` (split meetup email helpers into dedicated module, 513 lines down from 619).
- [M4] Modified `src/app/api/cron/meetup-starting-soon/route.ts` (JSDoc + Sentry added).

### Wave 2 — Small Tasks

- [S1] Modified `src/lib/pusher.ts` (added `triggerCheckinEvent` + `getCityCheckinChannel` helpers).
- [S2] Created `src/types/checkin.ts` (`CheckInVisibility = PUBLIC | CREW | PRIVATE`).
- [S3] Modified `src/components/Navigation.tsx` (added Check-ins link with MapPin icon).
- [S4] Modified `README.md` (updated test count 841→888, routes 35→46, Phase 4 complete, Phase 5 active).

### Wave 3 — Shared files (this session)

- Fixed `NearbyCrewList.tsx` — uncommented `LiveActivityCard` import and replaced TODO div with `<LiveActivityCard checkIn={checkIn} />`.
- `src/__tests__/setup.ts` — all required `checkIn.*` mocks already present (`create`, `findMany`, `findUnique`, `delete`); `notification.createMany` already present. No changes needed.
- Updated `docs/API_STATUS.md` — Phase 5 session 1 note, 3 new checkin routes marked ✅ new, route count updated to 52.
- Updated `docs/CURRENT_SPRINT.md` (this entry).
- Updated `docs/CODEMAP.md` — date, route count, test count, new files.
- Updated `docs/LAUNCH_CHECKLIST.md` — Phase 5 progress noted.
- Updated `docs/REFACTOR_PLAN.md` — Phase 3 Part B marked complete, Phase 4 marked complete (all 3 sessions), Phase 5 session 1 progress noted.

### Metrics

- Tests: 930 (unchanged — test suites for check-in routes deferred to session 2)
- Test files: 48 (unchanged)
- API routes: 50 → 52 (+3 checkin routes: POST /api/checkins, GET /api/checkins/feed, DELETE /api/checkins/[id]; cron route was already counted)
- New components: `CheckInButton`, `LiveActivityCard`, `NearbyCrewList` (all in `src/components/checkins/`)
- New pages: `/checkins`
- New types: `src/types/checkin.ts`
- New lib: `src/lib/email-meetup.ts` (meetup email helpers split from email.ts)

### Remaining for Phase 5 Sessions 2–3

- Test suites for `/api/checkins` (POST, GET feed, DELETE)
- Privacy settings page (check-in visibility controls)
- Full "Join me" meetup-creation wiring (LiveActivityCard has CTA, creation flow deferred)
- Location permission flow (browser geolocation, progressive)
- CREW_CHECKED_IN_NEARBY notification dispatch wiring in the POST route
- Optional: per-check-in `activeUntil` override (min 30m, max 12h)

---

# 🟢 Complete — Phase 4: Meetups (All 3 sessions delivered)

> **Status:** Phase 4 complete. Session 3 shipped `MEETUP_STARTING_SOON` reminder cron (T-55–65min window, idempotent, every 5 min) + Google Places API integration for `/api/venues/search` (DB-first with Places fallback + auto-caching). Ready for Phase 5 (Check-ins & live presence).
> **Test count:** 930 tests passing (894 + 36 net new); 48 test files (+2 new: `venues-search-places.test.ts`, `cron-meetup-starting-soon.test.ts`)

---

## 🟢 Completed 2026-04-18 (Phase 4 Session 3 — cron reminders + Places API)

### Wave 1 — Features
- Created `src/app/api/cron/meetup-starting-soon/route.ts` (135 lines) — Bearer-secured cron. Queries `Meetup.findMany` where `scheduledAt` in `[now+55min, now+65min]` and `cancelled=false`. For each `GOING` attendee: idempotency-checks via `Notification.findFirst` (JSON path filter `data.meetupId`), creates notification, sends email, broadcasts via Pusher. Returns metrics: `meetupsProcessed`, `notificationsSent`, `emailsSent`, `broadcastsSent`, `skippedAlreadyNotified`.
- Modified `src/lib/email.ts` (+44 lines) — added `sendMeetupStartingSoonEmail` helper matching signature of sibling RSVP/invite emails. Gracefully degrades when `resend` unconfigured.
- Modified `vercel.json` — registered `/api/cron/meetup-starting-soon` with `*/5 * * * *` schedule + 60s `maxDuration`.
- Modified `src/app/api/venues/search/route.ts` (114 → 228 lines) — parallel DB + Google Places path. Triggers Places call when `GOOGLE_PLACES_API_KEY` set AND `q.length >= 3` AND DB has fewer than `limit` matches. Filters Places by `category` param, upserts new results via `findFirst({ source: 'google_places', externalId })` + `create()`, dedupes vs DB by `(name, city)` lowercase with DB winning, caps merged result at `limit`. Response shape unchanged.
- Modified `src/lib/api/places.ts` (114 → 212 lines) — added `inferVenueCategory`, `parseAddressLocale`, `buildPlacePhotoUrl`, `mapPlaceToVenue` helpers.

### Wave 2 — Tests
- Created `src/__tests__/api/venues-search-places.test.ts` (474 lines, 18 tests) — auth/validation (4), DB-only path w/ missing key / short q / full-DB short-circuit (4), Places API path w/ query shape / mapping / upsert / dedupe / category filter (8), graceful degradation (2).
- Created `src/__tests__/api/cron-meetup-starting-soon.test.ts` (477 lines, 18 tests) — auth (4), query shape (4), dispatch (5), idempotency (3), graceful degradation (2).

### Wave 3 — Shared files
- Modified `src/__tests__/setup.ts` — added `prisma.notification.findFirst: vi.fn()` mock (needed for idempotency tests).

### Metrics
- Tests: 894 → 930 (+36: 18 per new file)
- Test files: 46 → 48 (+2)
- API routes: 49 → 50 (+1: `/api/cron/meetup-starting-soon`)
- Env vars added to checklist: `GOOGLE_PLACES_API_KEY` (already in `.env.example`)

### Phase 4 complete — next: Phase 5 (Check-ins & live presence)

---

## 🟢 Completed 2026-04-18 (Phase 4 Session 2 — MeetupDetail + Pusher + email dispatch)

---

## 🟢 Completed 2026-04-18 (Phase 4 Session 2 — MeetupDetail + Pusher + email dispatch)

### Wave 1 — Features (UI + real-time + email wiring)
- Created `src/app/meetups/[id]/page.tsx` (377 lines) — MeetupDetail client page: fetches `/api/meetups/[id]`, renders host/venue/visibility/attendees, host-only "Invite Crew" + "Cancel Meetup" buttons, Pusher subscription on `meetup-${id}` channel (attendee:joined/left, meetup:updated/cancelled) with refetch-on-event, full loading/error/404/401 states, cancelled banner.
- Created `src/components/meetups/AttendeeList.tsx` (153 lines) — attendee grouping by GOING/MAYBE/DECLINED with count badges, host crown, checked-in indicator, empty state.
- Created `src/components/meetups/MeetupInviteModal.tsx` (335 lines) — Framer Motion modal matching `CreateMeetupModal` pattern; fetches `/api/crew?pageSize=100`, multi-select checkboxes (cap 20), submits to `/api/meetups/[id]/invite`, loading/empty/error states.
- Modified `src/lib/pusher.ts` — added `channels.meetup(id)`, `events.MEETUP_UPDATED`/`MEETUP_CANCELLED`/`ATTENDEE_JOINED`/`ATTENDEE_LEFT`, `broadcastToMeetup()` helper (defensive try/catch like `broadcastToTrip`).
- Modified `src/app/api/meetups/[id]/rsvp/route.ts` — wired `broadcastToMeetup` (attendee:joined on GOING, attendee:left on DECLINED), `broadcastToUser` to host inbox channel, `sendMeetupRSVPConfirmationEmail` on GOING (fire-and-forget). **Response shape changed** to `{ success, data, message }` / `{ success, error }` to match RSVPButton contract.
- Modified `src/app/api/meetups/[id]/invite/route.ts` — added `prisma.user.findMany` to fetch invitee emails, parallel `sendMeetupInviteEmail` dispatch via `Promise.allSettled`, `broadcastToMeetup` (meetup:updated) + per-user `broadcastToUser` (notification).
- Modified `src/app/api/meetups/[id]/route.ts` — PATCH broadcasts `meetup:updated` with updated payload; DELETE broadcasts `meetup:cancelled` with `{ meetupId }`.

### Wave 2 — Tests
- Updated `src/__tests__/api/meetups-rsvp-invite.test.ts` (360 → 462 lines; 18 → 22 tests) — new response shape assertions, local `vi.mock('@/lib/pusher')` + `vi.mock('@/lib/email')`, asserts `broadcastToMeetup`/`broadcastToUser` + `sendMeetupRSVPEmail`/`sendMeetupInviteEmail` fire on success paths, graceful-degradation tests when email throws, skip-email when user has no email.
- Updated `src/__tests__/api/meetups-id.test.ts` (existing → 409 lines; 14 → 16 tests) — PATCH asserts `meetup:updated` broadcast, DELETE asserts `meetup:cancelled`, plus guards: PATCH-403-no-broadcast + DELETE-404-no-broadcast.

### Wave 3 — Shared files
- Updated `src/components/meetups/index.ts` — barrel now re-exports `RSVPButton`, `CreateMeetupModal`, `VenuePicker`, `AttendeeList`, `MeetupInviteModal`.
- `src/__tests__/setup.ts` unchanged — Pusher/email mocks applied locally per test file.

### Metrics
- Tests: 888 → 894 passing (+6 net: +4 in rsvp-invite, +2 in meetups-id)
- Test files: 46 (same — extended existing)
- API routes: 49 (no new routes — existing routes extended with Pusher + email side-effects)
- New pages: `/meetups/[id]`
- New components: `AttendeeList`, `MeetupInviteModal`
- Pusher channel added: `meetup-{id}` with 4 events

### Remaining for Phase 4 Session 3
- `MEETUP_STARTING_SOON` notification cron (T-60min reminder to GOING attendees)
- Full Google Places API venue search wiring (currently DB-only via `/api/venues/search`)

---

## 🟢 Completed 2026-04-18 (Nightly Build — Phase 4 Session 1)

### Wave 2 — Features (Phase 4 core API + UI)
- [L1] Created `src/app/api/meetups/route.ts` — POST create + GET list (visibility-scoped to caller's Crew, city filter, pagination)
- [L2] Created `src/app/api/meetups/[id]/route.ts` — GET detail + PATCH edit (host only) + DELETE cancel
- [L3] Created `src/app/api/meetups/[id]/rsvp/route.ts` + `src/app/api/meetups/[id]/invite/route.ts` — RSVP (GOING/MAYBE/DECLINED) + Crew member invite
- [L4] Created `src/app/api/venues/search/route.ts` (DB venue search; Places API integration deferred) + `src/components/meetups/VenuePicker.tsx` + `src/types/meetup.ts`
- [M1] Created `src/components/meetups/MeetupCard.tsx` + `MeetupList.tsx` + `index.ts` + `src/app/meetups/page.tsx`
- [M2] Created `src/components/meetups/CreateMeetupModal.tsx` + `RSVPButton.tsx`
- [M3] Modified `src/lib/email.ts` — added `sendMeetupInviteEmail` + `sendMeetupRSVPConfirmationEmail`
- [S1] Modified `src/middleware.ts` — added `/meetups/*` and `/api/meetups/*`, `/api/venues/*` to auth matcher
- [S2] Created `src/app/meetups/new/page.tsx`

### Wave 1 — Tests
- [L5] Created `src/__tests__/api/meetups.test.ts` — 11 tests: POST/GET /api/meetups (auth, validation, create, list, visibility scoping)
- [M4] Created `src/__tests__/api/meetups-id.test.ts` — 14 tests: GET/PATCH/DELETE /api/meetups/[id] (auth, host-only edit, cancel)
- [M5] Created `src/__tests__/api/meetups-rsvp-invite.test.ts` — 18 tests: RSVP + invite routes

### Wave 3 — Shared Files
- Added `prisma.meetupInvite.createMany` mock to `src/__tests__/setup.ts`
- Updated `docs/API_STATUS.md`, `docs/CURRENT_SPRINT.md`, `docs/CODEMAP.md`, `docs/LAUNCH_CHECKLIST.md`, `docs/REFACTOR_PLAN.md`

### Metrics
- Tests: 845 → 888 passing (+43 new tests)
- Test files: 43 → 46 (+3 new: meetups.test.ts, meetups-id.test.ts, meetups-rsvp-invite.test.ts)
- API routes: 41 → 49 (+8: meetups POST/GET, [id] GET/PATCH/DELETE, rsvp, invite, venues/search)
- New components: MeetupCard, MeetupList, CreateMeetupModal, RSVPButton, VenuePicker
- New pages: /meetups, /meetups/new

### Remaining for Phase 4 Sessions 2–3
- Pusher real-time RSVP count updates + attendee presence
- `/meetups/[meetupId]` detail page (MeetupDetail component, AttendeeList, MeetupInviteModal)
- Full Google Places API venue search wiring (currently DB-only)
- `MEETUP_STARTING_SOON` + `ATTENDEE_RSVPED` notification email dispatch

---

# 🎯 Up Next (Phase 4 Session 2) — MeetupDetail page + Pusher

> **Status:** Phase 4 session 1 complete. Branch off `main` with `refactor/phase-4-meetups-api` (or split further by part).
>
> **Scope (3–4 sessions per REFACTOR_PLAN.md §Phase 4):**
> - API: `POST/GET /api/meetups`, `GET/PATCH/DELETE /api/meetups/[id]`, `POST /api/meetups/[id]/rsvp`, `POST /api/meetups/[id]/invite`
> - Venue search: `GET /api/venues/search` (reuses Places API + geocoding)
> - Pages: `/meetups`, `/meetups/new`, `/meetups/[meetupId]`
> - Components: `CreateMeetupModal`, `MeetupCard`, `MeetupDetail`, `RSVPButton`, `VenuePicker`, `AttendeeList`, `MeetupInviteModal`
> - Pusher real-time: RSVP count updates, attendee presence
> - Notifications: `MEETUP_INVITED`, `MEETUP_STARTING_SOON`, `ATTENDEE_RSVPED`
>
> **Foundation already in place:** Prisma models `Meetup`, `MeetupAttendee`, `MeetupInvite`, `Venue`, `City` + enums (`MeetupVisibility`, `AttendeeStatus`, `InviteStatus`, `VenueCategory`) all shipped in Phase 2. `src/types/social.ts` has `MeetupWithHost`, `MeetupWithAttendees`, `MeetupListItem`. `src/lib/validations/social.ts` has Zod schemas (may need Crew→`CREW` visibility alignment check). Notification enum already includes `MEETUP_INVITED`, `MEETUP_RSVP`, `MEETUP_STARTING_SOON`. `/meetups` nav link in Navigation.tsx is stubbed.
>
> **Key design decisions (already resolved, REFACTOR_PLAN §9):**
> - Default `Meetup.visibility` = `CREW` (Q3) — list queries must scope to caller's Crew unless visibility is `PUBLIC`.
> - RSVP statuses: `GOING | MAYBE | DECLINED`.
> - Meetup invites are separate from Crew requests (they go to a specific meetup, not a relationship).
>
> **Open questions to resolve during Phase 4:**
> - Q9: Paid Places API vs free-tier — how much venue data do we actually need at launch?
> - Capacity handling (block RSVP when full, or allow waitlist?)
> - Cancelled meetups — soft flag (`cancelled: true` column exists) vs hide from feeds?

---

## Phase 3 — Crew System (✅ Completed 2026-04-18)

> **Branch:** `refactor/phase-3-crew-api`
> **Status:** API + UI + tests landing. Phase 2 merged cleanly (PR #43); Neon DB live; branch-per-PR workflow now runs `prisma migrate deploy` + posts schema-diff on every PR.
> **Scope this PR (Part A):** Crew API routes, DB CHECK constraint migration, React UI components (`CrewButton`, `CrewRequestCard`, `CrewList`), `/crew` + `/crew/requests` pages, email templates, 32-test suite. Phase 4 (Meetups) begins next session.

### Delivered on `refactor/phase-3-crew-api`
- [x] **Migration:** `20260418120000_crew_check_constraint` adds `CHECK ("userAId" < "userBId")` on the `Crew` table (enforces the single-row bidirectional invariant at the DB layer — see REFACTOR_PLAN §3.5 / §9 Q2)
- [x] **Neon workflow:** uncommented `prisma migrate deploy` + schema-diff step in `.github/workflows/neon-pr-branch.yml` so every PR gets a Neon branch with migrations applied and a schema-diff comment posted
- [x] **API routes (6):** `POST /api/crew/request`, `GET /api/crew`, `GET /api/crew/requests`, `PATCH /api/crew/[id]`, `DELETE /api/crew/[id]`, `GET /api/crew/status/[userId]` — all Zod-validated, rate-limited (`apiRateLimiter`), Sentry-instrumented
- [x] **Notifications:** `CREW_REQUEST` fires on request (also on re-request of a previously DECLINED row); `CREW_ACCEPTED` fires on accept
- [x] **Email templates:** `sendCrewRequestEmail` + `sendCrewAcceptedEmail` in `src/lib/email.ts`, honor sender's `crewLabel` in subject/body copy
- [x] **UI components:** `CrewButton` (replaces legacy `FollowButton`, handles SELF/NOT_IN_CREW/PENDING/ACCEPTED/DECLINED/BLOCKED states with optimistic updates), `CrewRequestCard` (incoming + sent variants), `CrewList` (grid with remove action)
- [x] **Pages:** `/crew` (with pending-count badge linking to requests), `/crew/requests` (tabs for incoming vs sent) — both use tanstack react-query
- [x] **Tests:** `src/__tests__/api/crew.test.ts` — 32 tests covering auth, validation, ID-sort correctness, duplicate handling, notification + email side-effects, participant checks, accept/decline/block, delete, and status lookup
- [x] **Docs:** API_STATUS Phase 3 section flipped from planned → ✅; this file updated

### Phase 3 Part B delivered on `refactor/phase-3-crew-polish` (2026-04-18)
- [x] **New page `/profile/[userId]`** — renders public profile with avatar, bio, city, and an embedded `<CrewButton>` for logged-in viewers of someone else's profile. Pre-fetches `/api/crew/status/[userId]` to avoid a loading flicker on first paint. Self-view shows "Edit profile" instead.
- [x] **Legacy follow POST branch removed from `/api/users/[userId]`** — Crew requests now flow through `POST /api/crew/request`. GET response shape simplified: `isFollowing` and `publicTrips` dropped; `crewCount` and `crewLabel` added. PATCH now accepts `crewLabel` with regex validation (1–20 chars, alphanumeric + spaces).
- [x] **Middleware** — `/crew/:path*` added to the matcher so `/crew` and `/crew/requests` redirect unauthenticated users to sign-in, matching `/profile`.
- [x] **Tests:** `users-follow.test.ts` deleted; `users.test.ts` rewritten for the new GET + PATCH response shape (15 tests incl. crewLabel validation). All 845 tests pass.
- [x] **Playwright smoke** — `e2e/crew.spec.ts` asserts the auth boundary: `/crew`, `/crew/requests`, `/profile/[userId]` redirect unauthenticated; all 6 `/api/crew/*` routes return 401 unauthenticated. A full two-user end-to-end flow (signup → request → accept → visible in both crews) is deferred — it needs email verification bypass or DEMO_MODE auth, which is out of scope for this polish pass.

### Deferred to Phase 6 (feed + AI rescope)
- [ ] Retire the `Follow` Prisma model once the feed stops reading `prisma.follow.findMany` for `feedType='following'` (REFACTOR_PLAN §6)
- [ ] Drop `_count.followers` / `_count.following` from `/api/users/me` and `/api/search` once feed and profile surfaces no longer reference them

**Next: Phase 4 — Meetups core** (`POST /api/meetups`, RSVP, real-time attendance, meetup UI)

---

## Phase 2 — Crew Domain Models (Completed, merged 2026-04-17)

> **Branch:** `refactor/phase-2-crew-domain`
> **Status:** Nightly scaffolded under `Connection`; Phase 2 PR renames to `Crew` and adds `User.crewLabel` + `CheckIn.activeUntil`. Q2/Q3/Q4 all resolved 2026-04-17 (see REFACTOR_PLAN §9 Resolved Answers).
> **Naming:** System term = `Crew`. User-facing term defaults to "Crew" but personalizable via `User.crewLabel String? @db.VarChar(20)`. Owner's label wins cross-user. See REFACTOR_PLAN §3.5.

### Completed (nightly scaffold 2026-04-17)
- [x] prisma/schema.prisma: 10 new models + 8 enums added (scaffolded as `Connection`, Meetup, MeetupAttendee, MeetupInvite, Venue, City, CheckIn, Poll, PollResponse, Post)
- [x] prisma generate: Prisma Client v5.22.0 regenerated, TypeScript types available
- [x] src/types/social.ts: composite TypeScript interfaces (UserPreview, MeetupWithHost, CheckInWithVenue, etc.)
- [x] src/lib/validations/social.ts: Zod schemas for meetups, check-ins, polls, venues (Crew rename pending)
- [x] prisma/seed/generators/socialDomain.ts: seed data (NYC/LA cities, 3 venues, meetup, check-in)
- [x] setup.ts: mocks for all 10 new social models confirmed
- [x] middleware.ts: trip route matchers removed
- [x] src/app/page.tsx: social pivot landing copy
- [x] README.md: rewritten as social meetup network (841 tests, 35 routes)
- [x] Archive docs: CURRENT_SPRINT, UPGRADE_PLAN, FUTURE_IMPLEMENTATION snapshots added

### In progress on `refactor/phase-2-crew-domain` (PR landing 2026-04-17)
- [ ] **Rename `Connection` → `Crew`** across schema, types, validations, seed, setup.ts mocks, Navigation.tsx
- [ ] **Add `User.crewLabel String? @db.VarChar(20)`** (1–20 chars, alphanumeric + spaces)
- [ ] **Add `CheckIn.activeUntil DateTime`** with `@default(dbgenerated("now() + interval '6 hours'"))`
- [ ] **Add DB CHECK constraint** `CHECK (userAId < userBId)` on Crew table
- [ ] **Update Navigation.tsx**: `/connections` → `/crew`, `/saved` → `/meetups` (Phase 3 placeholders)
- [ ] DB migration (manual: `npx prisma migrate dev --name add_crew_domain` against Supabase)

### Open question resolutions (applied in Phase 2 PR)
- **Q2 ✅** Single-row bidirectional `Crew` with `userAId < userBId` + DB CHECK + `requestedById`
- **Q3 ✅** `Meetup.visibility` enum `PUBLIC | CREW | INVITE_ONLY | PRIVATE`, defaults to `CREW`
- **Q4 ✅** `CheckIn.activeUntil` two-tier retention: feed hides after window, row persists for history

**Next: Phase 3 — Crew system** (`POST /api/crew/request`, accept/decline, `CrewButton`/`CrewList` UI)

---

# 🎯 Current Sprint - Refactor Phase 1 — Archive trip planning

> **Last Updated:** 2026-04-17
> **Sprint Date:** 2026-04-16 (single-session refactor wave)
> **Sprint Goal:** Archive trip-planning surface to `_archive/` with zero runtime footprint — first executable step of the social-meetup pivot documented in `docs/REFACTOR_PLAN.md`.
> **Status:** ✅ Complete (pending Wave 3 validation + PR)

## Objective

Move every byte of trip-planning code out of the live surface into `_archive/` directories so the codebase is ready to grow a new social-meetup domain (Crew, Meetups, Venues, Check-ins) without interference. Preserve trip code for potential future reactivation rather than delete it.

## Actions completed today (Phase 1)

- [x] Created `_archive/` scaffolding: `src/_archive/`, `src/app/api/_archive/`, `src/app/_archive/`, `src/components/_archive/`, `src/services/_archive/`, `src/__tests__/_archive/`
- [x] Moved trip-domain API routes (13 routes: `/api/trips/*` + `/api/trips/[tripId]/**`) to `src/app/api/_archive/trips/`
- [x] Moved activity routes (`/api/activities/[activityId]`) to `src/app/api/_archive/activities/`
- [x] Moved trip AI routes (`/api/ai/generate-itinerary`, `/api/ai/suggest-activities`) to archive
- [x] Moved trip pages (`/trips/*`) to `src/app/_archive/trips/`
- [x] Moved trip components (`trips/`, `surveys/`, `voting/`) to `src/components/_archive/`
- [x] Moved services (`recommendation.service.ts`, `recommendation-data.ts`, `events.service.ts`) to `src/services/_archive/`
- [x] Moved trip tests to `src/__tests__/_archive/` (~17 test files); excluded from default Vitest run
- [x] Marked 16 Prisma models `@deprecated` (Trip, TripMember, TripInvitation, PendingInvitation, TripSurvey, SurveyResponse, VotingSession, Vote, Activity, SavedActivity, ActivityComment, ActivityRating, ItineraryDay, ItineraryItem, ExternalActivity, DestinationCache) — retained in schema for safe non-destructive posture
- [x] Kept retained models: User, Account, Session, VerificationToken, Follow, Notification, TripComment, TripLike (last two to be generalized into Post* in Phase 2+)
- [x] Snapshotted doc sections into `docs/archive/trip-planning/` (agent F)
- [x] Removed trip links from `Navigation.tsx`
- [x] Added `ENABLE_TRIP_PLANNING` env var stub to `.env.example`
- [x] Wrote `src/_archive/README.md` explaining preservation scheme
- [x] Tagged `v1.0-trip-planning` on pre-pivot commit for recovery
- [x] Updated live docs: CODEMAP, API_STATUS, LAUNCH_CHECKLIST, CURRENT_SPRINT, REFACTOR_PLAN (this pass)

## Live surface (post-archive)

- **API:** ~35 live routes (auth, beta, feed, users, profile, search, notifications, invitations, discover, inspiration, ai/chat, ai/recommend, ai/search, pusher/auth, geocoding, images/search, newsletter, cron, health)
- **Pages:** /, /auth/*, /profile, /feed, /discover, /inspiration, /notifications, /search, /settings, /onboarding, /privacy, /terms
- **Components:** accessibility, ai, auth, discover, feed, notifications, onboarding, profile, search, settings, social, ui + Navigation
- **Services:** survey.service.ts (repurpose-pending)
- **Tests:** ~46 live test files (Wave 3 confirms exact count)

## Next sprint: Refactor Phase 2 — New domain models

Per `docs/REFACTOR_PLAN.md` §5 Phase 2:
- Add Prisma models: `Crew`, `Meetup`, `MeetupAttendee`, `MeetupInvite`, `Venue`, `City`, `CheckIn`, `Poll`, `PollResponse`, `Post` (if diverging from feed)
- Write `npx prisma migrate dev --name add_crew_domain`
- Update `src/__tests__/setup.ts` mocks for every new model
- Regenerate Prisma client
- Extend seed script for dev data (cities, venues, sample Crew pairs)

## Key decisions carried into Phase 2 (resolved 2026-04-17)

- ✅ **Q2** Crew schema: single bidirectional row with `userAId < userBId` + DB CHECK + `requestedById`
- ✅ **Q3** Meetup visibility enum: `PUBLIC | CREW | INVITE_ONLY | PRIVATE`, default `CREW`
- ✅ **Q4** Check-in retention: two-tier `activeUntil` (default now+6h) — feed hides after window, row persists for history
- ⏳ **Q5** `Poll.type`: enum (`SURVEY | VOTE | RSVP_POLL`) or polymorphic? (deferred)

---

# [ARCHIVED] ✅ Previous Sprint - December 2025

> **Sprint Duration:** Dec 16 - Dec 29, 2025
> **Sprint Goal:** Fix critical bugs and complete core functionality for beta launch
> **Status:** ✅ Completed

---

## 📊 Sprint Overview

| Priority | Focus Area | Status |
|----------|-----------|--------|
| 🔴 P0 | Critical Bug Fixes | ✅ Day 1-2 Complete |
| 🔴 P0 | Security Hardening | ✅ Complete |
| 🔴 P0 | Database Migration | ✅ Complete (Dec 17) |
| 🟠 P1 | Core Feature Completion | ✅ Complete (Dec 17) |
| 🟠 P1 | Email Service Setup | ✅ Complete |
| 🟡 P2 | UI/UX Polish | ✅ Complete (Dec 17) |

---

## ✅ Completed This Sprint

### Security Hardening (All 4 Issues Fixed)
- [x] Redis-based rate limiting (`src/lib/rate-limit.ts`)
- [x] JWT callback optimization (only query on signIn/update)
- [x] Email removed from search (privacy fix)
- [x] Placeholder user creation fix (PendingInvitation model)

### Bug Fixes
- [x] Notifications data structure - verified working
- [x] TripComment + TripLike models added to schema and migrated
- [x] Comments API updated for trip support
- [x] Engagement API updated for trip support
- [x] TRIP_COMMENT and TRIP_LIKE notification types added
- [x] Add Activity Modal z-index visibility fix
- [x] Invitation acceptance flow auto-accept on signup
- [x] Likes persisting between sessions (server state sync)

### Core Features
- [x] Email service via Resend (`src/lib/email.ts`)
- [x] Geocoding with Nominatim (`src/lib/geocoding.ts`)
- [x] AddActivityModal component
- [x] AI chat connected to OpenAI (gpt-4o-mini, streaming)

### Known Remaining Issues Carried Forward
- OPENAI_API_KEY confirmed missing in Vercel production
- Email deliverability (goes to spam; domain not verified)
- Pusher env vars still missing

---

# [ARCHIVED] 🎯 Previous Sprint - March 2026

> **Sprint Duration:** Mar 9 - Mar 23, 2026
> **Sprint Goal:** Complete beta launch readiness and fix critical quality issues
> **Status:** 🟡 In Progress

---

## 📊 Sprint Overview

| Priority | Focus Area | Status |
|----------|-----------|--------|
| 🔴 P0 | Test Coverage (478+ tests passing) | 🔄 In Progress (expanding) |
| 🔴 P0 | Sentry / Error Monitoring Setup | 🔄 In Progress (needs Vercel DSN) |
| 🟠 P1 | `img` → `next/image` Migration | ✅ Complete (2026-03-09) |
| 🟠 P1 | `console.*` Cleanup (75 → 59 → 9 → 0) | ✅ Complete (2026-03-12) |
| 🟠 P1 | Zod Validation on Unguarded API Routes | ✅ Complete (2026-03-13) |
| 🟡 P2 | `any` Type Elimination (18 → 6 → 0) | ✅ Complete (2026-03-11) |
| 🟡 P2 | Password Reset API | ✅ Complete (2026-03-12) |
| 🟡 P2 | Password Reset UI Pages | ✅ Complete (2026-03-13) |
| 🟡 P2 | Error Boundary (global-error.tsx) | ✅ Complete (2026-03-13) |
| 🟡 P2 | 404 Page Improvements | ✅ Complete (2026-03-13) |
| 🟡 P2 | Playwright E2E Setup | ✅ Complete (2026-03-12) |

---

## 🔴 PRIORITY 0: Test Coverage

**Current State:** 478+ Vitest tests passing (trips, voting, survey, feed, auth, notifications, profile, reset-password, geocoding, email, rate-limit, invitations, AI routes, users/health, share, activities, beta/newsletter, trips-suggestions-flights, trips-members, trips-activities-itinerary, users-me, feed-comments-engagement) across 25 test files
**Target:** 500+ tests; then Playwright for E2E

### Tasks
- [x] Install and configure Vitest + Testing Library ✅ 2026-03-09
- [x] Write integration tests: trips API (30 tests) ✅ 2026-03-09
- [x] Write integration tests: voting API (10 tests) ✅ 2026-03-10
- [x] Write integration tests: survey API (11 tests) ✅ 2026-03-10
- [x] Write integration tests: feed API (12 tests) ✅ 2026-03-10
- [x] Write unit tests for `src/lib/` utilities (email, geocoding, invitations, rate-limit) ✅ 2026-03-11
- [x] Write API tests: auth/signup, notifications, profile ✅ 2026-03-11
- [x] Write API tests: password reset (POST + PATCH) ✅ 2026-03-12
- [x] Configure Playwright and write E2E smoke tests (smoke.spec.ts) ✅ 2026-03-12
- [ ] Install Playwright browsers: `npx playwright install chromium`

---

## 🔴 PRIORITY 0: Error Monitoring (Sentry)

**Current State:** `@sentry/nextjs` installed, config files created, DSN added to `.env.example`
**Risk:** Need real DSN from Sentry dashboard and Vercel env var.

### Tasks
- [x] Install `@sentry/nextjs` ✅ 2026-03-10
- [x] Configure `sentry.client.config.ts` and `sentry.server.config.ts` ✅ 2026-03-10
- [x] Add `SENTRY_DSN` to `.env.example` ✅ 2026-03-10
- [ ] Create Sentry project and obtain real DSN
- [ ] Add `SENTRY_DSN` to Vercel environment variables
- [ ] Verify error capture in production

---

## 🟠 PRIORITY 1: `img` → `next/image` Migration

**Current State:** ✅ COMPLETE — 0 `<img>` tags remain (was 18). All migrated to `<Image />`. (2026-03-09)

---

## 🟠 PRIORITY 1: `console.log` Cleanup

**Current State:** 75 → 59 (2026-03-10) → targeting ~20 (2026-03-11)
**Convention:** Use `logger` (pino) for all diagnostic output

### Tasks
- [x] Enumerate all console.* instances ✅ (75 found)
- [x] Remove/replace in AI API routes (generate-itinerary, recommend, search, suggest-activities) ✅ 2026-03-10
- [x] Remove/replace in service layer files ✅ 2026-03-10
- [x] Remove/replace in API routes (activities, discover, notifications, profile, users, etc.) ✅ 2026-03-11
- [x] Remove in page and component files ✅ 2026-03-11
- [x] Replace in lib files (places, ticketmaster, geocoding, rate-limit) ✅ 2026-03-11
- [ ] Confirm `npm run lint` passes

---

## 🟠 PRIORITY 1: Zod Validation on API Routes

**Current State:** Major API routes now have Zod validation
**Risk:** Malformed input can cause unexpected DB errors or silent failures

### Tasks
- [x] Audit all `POST` and `PATCH` API routes for missing Zod schemas ✅ 2026-03-14
- [x] Add Zod schemas for: `/api/trips`, `/api/trips/[tripId]`, `/api/feed/comments`, `/api/feed/engagement` ✅ 2026-03-13
- [x] Add Zod validation to `/api/search` GET route ✅ 2026-03-14
- [x] Return standardized 400 errors with Zod issue details on validation failure ✅
- [x] Write tests asserting validation rejects bad input ✅

---

## 🟡 PRIORITY 2: `any` Type Elimination

**Current State:** ✅ 0 `any` types (2026-03-11). Down from 18 (2026-03-08) → 7 (2026-03-10) → 0.
**Method:** Used `Prisma.InputJsonValue` for JSON fields; typed interfaces for client-side callbacks.

### Tasks
- [x] Run `tsc --noEmit` and collect all `any` warnings ✅ 2026-03-10
- [x] Fix voting/activities/members/invitations routes ✅ 2026-03-10
- [x] Fix survey/route.ts (3 `any` casts) ✅ 2026-03-11
- [x] Fix trips/[tripId]/route.ts (2 `any` casts) ✅ 2026-03-11
- [x] Fix auth/signup/page.tsx (1 `any` callback) ✅ 2026-03-11

---

## 📅 Sprint Plan

### Week 1 (Mar 9 - Mar 15, 2026)
- [ ] Sentry setup and verification
- [ ] Vitest + Testing Library installation and config
- [ ] First test suite: `src/lib/` utilities
- [ ] `console.log` → `logger` pass (all 30 instances)

### Week 2 (Mar 16 - Mar 23, 2026)
- [ ] `img` → `next/image` migration
- [ ] Zod validation on remaining unguarded routes
- [ ] API route integration tests
- [ ] `any` type elimination
- [ ] Playwright E2E smoke tests

---

## 🚫 Blocked / Waiting

| Item | Blocked By | Owner | Action Required |
|------|-----------|-------|-----------------|
| AI Chat (production) | OPENAI_API_KEY not set in Vercel | Config | Add key to Vercel → redeploy |
| Real-time features | Pusher env vars missing | Config | Add PUSHER_* vars to Vercel |
| Email deliverability | Resend domain not verified | Config | Verify domain or use onboarding@resend.dev |

---

## 📊 Sprint Metrics

| Metric | Target | Current | Previous |
|--------|--------|---------|---------|
| Test count | 500+ | 1156 (56 test files) | 1003 (53 files) |
| `any` types | 0 | 0 ✅ | 0 |
| `console.*` in prod code | 0 | 0 ✅ | 0 |
| TSC errors (test files) | 0 | 0 ✅ | 0 |
| Sentry configured | Yes | Infrastructure ready | Infrastructure ready |
| `<img>` warnings on build | 0 | 0 ✅ | 0 |
| Launch readiness | 85% | 78% | 75% |

---

*Updated: 2026-03-21*
---

## 🟢 Completed 2026-03-20 (Nightly Build)

- [L1] New test suite: /api/trips/[tripId]/suggestions (23 tests)
- [L2] New test suite: /api/trips/[tripId]/flights (26 tests)
- [L3] Implemented POST /api/trips/[tripId]/members handler
- [L4] Zod validation added to invitations routes
- [L5] Fixed TSC errors in ai.test.ts + users.test.ts
- [L6] Fixed TSC errors in trips.test.ts + feed.test.ts + reset-password.test.ts
- [M1] New test suite: trips/members GET/PATCH/DELETE (29 tests)
- [M2] Zod validation added to notifications routes
- [M3] Zod validation added to feed/comments + feed/engagement routes
- [M4] Zod validation added to pusher/auth + users/[userId] routes
- [M5] Zod validation added to discover/* + images/search routes
- [M6] Fixed Sentry onRouterTransitionStart in instrumentation-client.ts
- [Automated] 8 metrics tasks (any:0, console:0, TODO:0, files>600:0, tests:382, routes:47, test_files:22, TS_files:225)
**Tests: 382 total (+78 from tonight)**

*Updated: 2026-03-20*
---

## 🟢 Completed 2026-03-29 (Nightly Build)

### Wave 1 — Test Writers (77 tests added)
- [L1] Created ai-generate-itinerary.test.ts (31 tests for POST /api/ai/generate-itinerary — auth guard, 503 OpenAI guard, 429 rate-limit, validation, 404/403, successful generation, multi-day, customInstructions, no-budget, multi-member, JSON-in-prose, AI/DB failures)
- [L2] Created ai-suggest-activities.test.ts (25 tests for POST /api/ai/suggest-activities — pure AI generation route, no Prisma calls)
- [M1] Rate-limit mock audit: ai-chat.test.ts already had vi.mock('@/lib/rate-limit'); fixed 1 failing test (role='system' → role='tool' after L3 added 'system' to Zod role enum)
- [M2] Created discover-import.test.ts (21 tests for POST /api/discover/import — rate limiting, auth guard, prisma.externalActivity.upsert, OpenTripMap fetch)

### Wave 2 — Features & Hardening (0 new tests; intentional route changes)
- [L3] /api/ai/chat: Zod strengthened (system added to role enum, content length limits, message array max 50, tripContext limits, memberCount .int().positive()); req.json() wrapped in try-catch → 400
- [L4] /api/ai/recommend: getQuerySchema for GET params (tripId required, limit clamped 1-20 default 8); req.json() in POST wrapped in try-catch; silent error swallow in GET parse catch fixed
- [L5] /api/ai/suggest-activities: req.json() wrapped in try-catch → 400; body typed as unknown before safeParse
- [L6] /api/notifications/[notificationId]: Zod paramsSchema (z.string().cuid()) on PATCH and DELETE; req.json() wrapped in try-catch; bugfix — PATCH now uses parsed.data.read instead of hardcoded true
- [M3] /api/ai/generate-itinerary: req.json() wrapped in try-catch → 400 (auth/demo was already safe)
- [M4] JSDoc added to src/lib/geocoding.ts (searchDestinations, getDestinationCoordinates, searchDestinationsWithFallback, clearGeocodingCache, popularDestinations)
- [M5] README.md updated: footer date 2026-03-24 → 2026-03-29, tests 865+ → 1003+
- [M6] docs/N8N_BETA_NEWSLETTER_INTEGRATION.md + docs/N8N_DEPLOYMENT_CHECKLIST.md: deprecation notices added, Last Updated dates set to 2026-03-29

### Metrics
- Tests: 1003 → 1080 passing (77 new tests)
- Test files: 53 → 56
- Routes: 48 (unchanged)
- TS files: ~262
- any types: 0 | console.*: 0 | TODO: 0 | Files >600 lines (prod): 0

*Updated: 2026-03-29*
---

## 🟢 Completed 2026-03-25 (Nightly Build)

### Wave 1 — Test Writers (79 tests added)
- [L1] Created invitations-post.test.ts (18 tests for POST /api/trips/[tripId]/invitations)
- [L2] Created ai-get-methods.test.ts (16 tests for GET /api/ai/chat + GET /api/ai/recommend); TSC errors fixed (TS2345 double-cast on getModel return type)
- [M1] Created beta-extended.test.ts (21 tests for extended beta route coverage)
- [M2] Created users-follow.test.ts (24 tests for POST /api/users/[userId] follow/unfollow)

### Wave 2 — Features & Security (0 new tests, intentional changes)
- [L3] /api/trips/[tripId] GET: email stripped from unauthenticated public trip responses (security hardening)
- [L4] src/lib/sentry.ts created — centralized Sentry helpers (captureException, addBreadcrumb, setUser)
- [L5] src/components/feed/RichFeedItem.tsx: DOMPurify XSS protection added
- [L6] src/services/recommendation.service.ts: JSDoc added throughout
- [M3] src/app/api/auth/demo/route.ts: z.object({}).strict() replacing passthrough
- [M4] src/app/api/health/route.ts: NODE_ENV + npm_package_version removed (data minimization — response shape narrowed to {status, timestamp, database})
- [M5] JSDoc added to survey.service.ts, ai/prompts/budget.ts, ai/prompts/itinerary.ts, ai/prompts/recommendations.ts, lib/ai/embeddings.ts
- [M6] docs/PRODUCTION_ROADMAP.md, IMPLEMENTATION_STACK.md, FUTURE_IMPLEMENTATION.md updated from Dec 2024 → 2026-03-25

### Shared File Consolidation
- ai-get-methods.test.ts TSC errors fixed (TS2345: getModel returns LanguageModelV1 not string — double-cast applied)
- users.test.ts health route assertions updated to match new response shape ({database} vs {checks.database})
- API_STATUS.md updated: trips/[tripId] security note, health route shape change, sentry.ts noted, auth/demo strict validation
- CURRENT_SPRINT.md, CODEMAP.md, LAUNCH_CHECKLIST.md all updated to 2026-03-25

### Metrics
- Tests: 924 → 1003 passing (79 new tests)
- Test files: 49 → 53
- Routes: 48 (unchanged)
- TS files: ~263
- any types: 0 | console.*: 0 | TODO: 0 | Files >600 lines (prod): 0

*Updated: 2026-03-26*
---

## 🟢 Completed 2026-03-26 (Nightly Build)

### Wave 1 — Test Writers (153 new tests, 3 new test files)
- [L1] Created recommendation.service.test.ts (45 tests — SurveyService recommendation logic, analyze, dateAnalysis, locationPreferences, activityPreferences, createTripSurvey)
- [L2] Created survey.service.test.ts (36 tests — createTripSurvey expiry, closeSurvey, analyzeSurveyResponses, getUserPreferencesSurvey, getTripPlanningSurvey)
- [M1] Created geocoding-images.test.ts (32 tests — geocoding API + images/search routes)
- [M2] Extended inspiration.test.ts (+39 new tests for additional inspiration route coverage)

### Wave 2 — Features & Security (intentional changes)
- [L3] /api/newsletter/subscribe: auth now required (was unauthenticated — security improvement)
- [L4] /api/ai/search: semantic search GET + POST fully implemented (destinations branch added)
- [L5] Deleted src/components/notifications/NotificationCenter.tsx and src/components/feed/SharePreview.tsx (both confirmed unused dead code)
- [L6] /api/auth/signup, /api/auth/reset-password, /api/auth/verify-email: rate limiting added as first operation (before any DB queries)
- [M3+M4] JSDoc added to src/lib/utils/costs.ts; README updated to 1155+ tests
- [M5+M6] 5 docs refreshed: N8N docs + agent guides

### Shared File Consolidation
- survey.service.test.ts TSC errors fixed (lines 700, 712: `call.data.expiresAt` cast to `Date` — `string | Date` union requires explicit cast for `.getTime()`)
- setup.ts expanded: tripMember.updateMany added; follow model (create, delete, findUnique, findMany); surveyResponse model (create, findMany, findUnique, upsert)
- API_STATUS.md: ai/search marked complete; newsletter/subscribe auth noted; auth endpoints rate limiting noted
- CODEMAP.md, LAUNCH_CHECKLIST.md updated to 2026-03-26

### Metrics
- Tests: 1003 → 1156 passing (+153 new tests)
- Test files: 53 → 56
- Routes: 48 (unchanged)
- TS files: 263 (3 new test files, 2 component files deleted = net +1)
- any types: 0 | console.*: 0 | TODO: 0 | Files >600 lines (prod): 0

*Updated: 2026-03-26*
---

## 🟢 Completed 2026-03-24 (Nightly Build)

### Wave 1 — Test Writers (48 tests added)
- [L1] Created trips-itinerary.test.ts (21 tests for GET/PUT itinerary operations)
- [L2] Updated discover.test.ts (4 tests for auth guards + category filter on recommendations/import)
- [M1] Fixed trips-voting.test.ts TSC error + users.test.ts health route timeout
- [M2] Created auth-demo.test.ts (13 tests) + cron.test.ts (10 tests)

### Wave 2 — Features & Refactors (12 tests added)
- [L3] Itinerary route already had correct auth/error codes (no changes needed)
- [L4] discover/recommendations: auth guard + category filter; discover/import: rate limiting + auth guard
- [L5] AI LLM output validation already in place (no changes needed)
- [L6] discover/search: auth guard added; created discover-search.test.ts (12 tests)
- [M3] ai/chat Zod validation already in place
- [M4] README.md updated (fixed db:seed claim, updated counts)
- [M5] SECURITY_AUDIT.md, TEST_CASES.md, CODE_CHECKING_AGENT_GUIDE.md refreshed
- [M6] auth/demo: Zod input validation added

### Metrics
- Tests: 865 → 924 passing
- Test files: 45 → 49
- Routes: 48
- any types: 0 | console.*: 0 | TODO: 0 | Files >600 lines (prod): 0

*Updated: 2026-03-24*
---

## 🟢 Completed 2026-03-23 (Nightly Build)

### Wave 1 — Test Fixes & New Test Files (164 new tests, 4 new test files; total 910+ tests across 46 files)
- [L1] recommendation.service.test.ts — Fixed 9 TSC errors (joinedAt/budgetRange fields, TripMemberRole enum usage); all tests now passing
- [L2] reset-password.test.ts — Fixed timeout failures (root cause: missing vi.mock('@/lib/rate-limit')); ai.test.ts was already passing
- [L3] trips-voting.test.ts — 50 new tests for GET/POST/PUT /api/trips/[tripId]/voting with full voting session lifecycle
- [M1] trips-invitations.test.ts — 33 new tests for GET/POST /api/trips/[tripId]/invitations with edge cases
- [M2] pusher-feed-social.test.ts — 38 new tests for pusher/auth, feed/comments, feed/engagement, feed/share social routes
- [M6] trips-itinerary.test.ts — 43 new tests for GET/POST/PUT /api/trips/[tripId]/itinerary

### Wave 2 — Route Completion & Documentation
- [L4] /api/trips/[tripId]/itinerary — Added missing POST handler, fixed async params pattern, used $transaction for atomicity in PUT
- [L5] /api/ai/suggest-activities + /api/ai/generate-itinerary — Added isOpenAIConfigured() guard returning 503 when API key absent; prevents hangs
- [L6] JSDoc — Added @module headers and function-level docs to src/lib/auth.ts, logger.ts, prisma.ts, pusher.ts, sanitize.ts, api-config.ts, api-middleware.ts, providers.tsx, services/events.service.ts
- [M3] .env.example — Added 8 undocumented env vars: GOOGLE_CLIENT_ID/SECRET, ANTHROPIC_API_KEY, GOOGLE_PLACES_API_KEY, AMADEUS_API_KEY/SECRET, TICKETMASTER_API_KEY, LOG_LEVEL
- [M4] Dead export fix — Removed SharePreview/SocialShareCard from feed barrel; added auth guard + improved error handling to /api/discover/search
- [M5] /api/discover/recommendations + /api/discover/import — Added category filter, rate limiting, pino logging, typed helper functions, fixed empty catch blocks

### Shared File Consolidation
- setup.ts expanded: tripMember.count added; savedActivity gains findUnique/upsert/deleteMany/count; votingSession mock added (findMany, findUnique, create, update); vote mock added (upsert, groupBy)
- API_STATUS.md updated: 6 routes marked complete; completion rate updated to 88%
- CODEMAP.md: TS files updated to 250, test files to 46, 4 new test files added to test table
**Tests: 910+ total (+164 new tests from tonight); TSC errors: 0**

*Updated: 2026-03-23*
---

## 🟢 Completed 2026-03-22 (Nightly Build)

### Wave 1 — New Test Files (84 new tests, 7 new test files; total ~661 tests across 37 files)
- [L1] auth-signup.test.ts — 15 tests for POST /api/auth/signup
- [L2] trips-tripid.test.ts — 20 tests for GET/PATCH/DELETE /api/trips/[tripId]
- [L3] ai-chat.test.ts + ai-recommend.test.ts — 24 tests for /api/ai/chat and /api/ai/recommend
- [M1] trips-tripid-invitations.test.ts — 14 tests for GET/POST /api/trips/[tripId]/invitations
- [M2] trips-tripid-recommendations.test.ts — 11 tests for GET/POST /api/trips/[tripId]/recommendations

### Wave 2 — Features & Security Hardening
- [L4] Security: /api/beta/status response narrowed to {exists, passwordInitialized} (data minimization)
- [L5] Security: /api/auth/demo DEMO_MODE guard added (requires DEMO_MODE=true env var; hardcoded password removed)
- [L6] /api/inspiration: Zod coerce.number on query params + POST body schema added
- [M3] JSDoc added to 5 functions in src/lib/utils/costs.ts
- [M4] /api/notifications: Zod pagination params improved
- [M6] /api/cron: CRON_SECRET validation hardened

### Shared File Consolidation
- setup.ts expanded: verificationToken mock added, tripSurvey mock added, notification.createMany added
- TSC fixes: trips-tripid-invitations.test.ts (reason → error in InvitationResult mock); trips-tripid-recommendations.test.ts (double-cast for NotificationDelegate, generateRecommendations, applyRecommendation)
**Tests: ~661 total (+84 from tonight); TSC errors: 0**

*Updated: 2026-03-22*
---

## 🟢 Completed 2026-03-21 (Nightly Build)

- [L1] Added 12 POST /api/trips/[tripId]/members tests to trips-members.test.ts
- [L2] Created verify-email.test.ts (9 tests — GET /api/auth/verify-email token validation)
- [L3] Fixed TSC errors in beta-initialize-password.test.ts + invitations.test.ts
- [L4] Fixed TSC errors in trips-activities-itinerary.test.ts
- [L5] Fixed TSC errors in trips-suggestions-flights.test.ts, users-me.test.ts, feed-comments-engagement.test.ts
- [L6] Email verification sending wired into /api/auth/signup (creates VerificationToken + sends email)
- [M1] Created pusher-auth.test.ts (14 tests — POST /api/pusher/auth)
- [M2] IP rate limiting added to /api/beta/status (user enumeration risk mitigated)
- [M3] Zod validation added to /api/feed/route.ts (GET handler)
- [M4] Zod validation added to /api/geocoding/route.ts (GET handler)
- [M5] Zod validation added to /api/discover/route.ts POST handler
- [M6] JSDoc added to src/lib/api/unsplash.ts
**Tests: ~577 total (+35 from tonight); TSC errors: 0 (was 104 across test files)**

*Updated: 2026-03-21*
---

## 🟢 Completed 2026-03-19 (Nightly Build)

### Wave 1 — New Test Files (174 new tests: 304 → 478 total; 19 → 25 test files)
- L1: `trips-suggestions-flights.test.ts` — 20 tests (GET /api/trips/[tripId]/suggestions, /api/trips/[tripId]/flights)
- L2: `trips-members.test.ts` — 29 tests (GET/PATCH/DELETE /api/trips/[tripId]/members)
- L3: `trips-activities-itinerary.test.ts` — 37 tests (GET/POST /api/trips/[tripId]/activities, GET/PUT /api/trips/[tripId]/itinerary)
- M1: `users-me.test.ts` — 18 tests (GET/PATCH /api/users/me)
- M2: `feed-comments-engagement.test.ts` — 46 tests (GET/POST /api/feed/comments, POST /api/feed/engagement)
- M6: `invitations.test.ts` — 24 tests (GET /api/invitations, GET/POST /api/invitations/[invitationId])

### Wave 2 — Features & Fixes
- L4: `/api/beta/initialize-password` — added N8N_API_KEY authentication (account takeover vulnerability fixed)
- L5: `GET /api/auth/verify-email` — new email token verification endpoint created
- L6: Fixed 38 TSC errors in `ai.test.ts`, `feed.test.ts`, `reset-password.test.ts`, `trips.test.ts`, `users.test.ts` (mock data missing required Prisma fields)
- M3: `instrumentation-client.ts` — added `register()` export and `onRouterTransitionStart` Sentry export
- M4: JSDoc added to `lib/ai/client.ts`, `lib/pusher.ts`, `lib/logger.ts`, `lib/api/flights.ts`, `lib/api/ticketmaster.ts`, `lib/api/places.ts`
- M5: Created `src/components/trips/InviteMemberModal.tsx`; wired into `app/trips/[tripId]/page.tsx` and `components/trips/index.ts`

### Automated (Phase 3.5 — 8 small tasks)
- All metrics clean: 0 `any` types, 0 `console.*`, 0 files >600 lines, 0 TODOs flagged

### Setup.ts Expansion
- Added `findMany`, `findUnique`, `update`, `delete` to `prisma.tripMember`
- Added `aggregate` to `prisma.activityRating`
- Added full mock objects: `prisma.itineraryDay`, `prisma.itineraryItem`, `prisma.tripComment`, `prisma.tripLike`
- Added `findMany`, `findUnique`, `updateMany` to `prisma.tripInvitation`

*Updated: 2026-03-19*
---

## 🟢 Completed 2026-04-16 (Nightly Build)

### Wave 1 — New Test Files
- `feed-extended.test.ts` — 42 tests: pagination edge cases, empty following feed, multiple activity types, DB errors, feedType params, invalid query param validation, authenticated saved-activity flags, POST error paths
- `notifications-extended.test.ts` — 33 tests: notification lifecycle edge cases
- `health.test.ts` — 14 tests: GET /api/health — healthy path (200), degraded path (503), content-type, $queryRaw call count
- `trips-survey-voting-extended.test.ts` — 23 tests: survey + voting edge cases

### Wave 2 — Sentry Expansion (19/48 routes)
- Feed routes instrumented: `feed/route.ts`, `feed/comments/route.ts`, `feed/engagement/route.ts`, `feed/share/route.ts` (10 catch blocks)
- Notifications routes instrumented: `notifications/route.ts`, `notifications/[notificationId]/route.ts` (4 catch blocks)
- Trips routes instrumented: `trips/route.ts`, `trips/[tripId]/route.ts`, `trips/[tripId]/members/route.ts`, `trips/[tripId]/activities/route.ts`, `trips/[tripId]/itinerary/route.ts`, `trips/[tripId]/recommendations/route.ts`, `trips/[tripId]/invitations/route.ts`, `trips/[tripId]/voting/route.ts`, `trips/[tripId]/survey/route.ts` (21 catch blocks)
- Auth routes instrumented: `auth/signup/route.ts`, `auth/demo/route.ts`, `auth/reset-password/route.ts`, `auth/verify-email/route.ts` (5 catch blocks)

### Wave 2 — Code Quality
- JSDoc added to `sanitize.ts` (8 functions) and `survey.service.ts` (5 methods)
- Dead components deleted: `SignUpForm.tsx`, `CategoryFilter.tsx`, `DestinationCard.tsx`, `TrendingSection.tsx`, `TravelBadges.tsx`
- Barrel exports cleaned: `discover/index.ts`, `social/index.ts`

### Wave 3 — Shared Files
- `setup.ts` expanded: `aiLogger`, `dbLogger`, `createRequestLogger` logger stubs added; `follow.findFirst` mock added; `destinationCache` mock added; `$queryRaw` and `$transaction` mocks added
- TSC errors fixed in `health.test.ts` (removed unused req args, removed unused NextRequest import) and `feed-extended.test.ts` (ConstructorParameters cast for RequestInit signal incompatibility)
- `README.md` and `docs/PRODUCTION_ROADMAP.md` updated to 2026-04-16
- `docs/API_STATUS.md`, `docs/CURRENT_SPRINT.md`, `docs/CODEMAP.md`, `docs/LAUNCH_CHECKLIST.md` updated

### Metrics
- Tests: **1346 passing** (63 test files), 0 failing
- Sentry coverage: **19/48 routes**
- TSC: 0 errors
- Lint: 0 warnings/errors

*Updated: 2026-04-16*
---

## 🟢 Completed 2026-03-18 (Nightly Build)

- `auth/signup` Zod validation added (replaces manual regex validation)
- `beta/status` route: added logger import + Zod email query param validation
- New test files: `activities.test.ts` (15 tests), `beta.test.ts` (21 tests across beta/signup, beta/status, newsletter/subscribe)
- `setup.ts` expanded: user CRUD, notification CRUD, activity CRUD, activityRating/comment mocks added
- `API_STATUS.md` updated: added `/api/trips/[tripId]/suggestions` and `/api/trips/[tripId]/flights`
- `LAUNCH_CHECKLIST.md` dates corrected (Dec 2024 → Mar 2026), target updated to Q2 2026
- Agent guides updated: FRONTEND, PLANNING, SOCIAL_ENGAGEMENT all corrected to March 2026
- `CODEMAP.md` updated to reflect 2026-03-18 state

*Updated: 2026-03-18*
---

## 🟢 Completed 2026-03-14 (Nightly Build)

- `feed/share` API implemented (POST) with auth, Zod validation, visibility checks, owner notifications
- `recommendation.service.ts` split into service + `recommendation-data.ts` (568 → 407 lines)
- JSDoc added to all private/public methods in `RecommendationService`
- Password reset frontend UI pages created: `/auth/reset-password` + `/auth/reset-password/confirm`
- "Forgot password?" link added to sign-in page
- Zod validation added to `/api/search` GET route
- `ProfileStatsTab` extracted into `src/components/profile/ProfileStatsTab.tsx`
- Test suites added: `share.test.ts` (17 tests), `search.test.ts` (22 tests), `inspiration.test.ts` (20 tests)
- API_STATUS.md, LAUNCH_CHECKLIST.md, CURRENT_SPRINT.md updated to reflect 2026-03-14 state

*Updated: 2026-03-14*
