# EXTRACTION_PLAN — multi-brand Marketing OS (da + oya)

> Status: **AUDIT ONLY — no code changed.** Created 2026-10-20 against `main` @ `bc995c1`.
> Goal: one codebase / one Docker image serving `www.dealeraddendums.com` (tenant `da`)
> and `www.ownyourapp.ai` (tenant `oya`), brand resolved per request from the `Host` header.
> AWS region for all new oya infrastructure: **us-west-2**.

---

## 1. Hard-coded DA values — inventory

Legend: **ENV** = already an env var (fine for one brand, wrong for two: env is per process,
not per request) · **LIT** = string literal in code · **BUILD** = `NEXT_PUBLIC_*`, inlined at
`next build` time, so it can never differ per host in a single image.

### 1.1 Domain / site URL
| Where | Kind | Value |
|---|---|---|
| `next.config.js:4` `serverActions.allowedOrigins` | LIT | `dealeraddendums.com` |
| `next.config.js:8-9` `images.remotePatterns` | LIT | `dealeraddendums.com`, `www.dealeraddendums.com` |
| `next.config.js:20` CORS `Access-Control-Allow-Origin` on `/api/*` | LIT | `https://dealeraddendums.com` (single value; needs per-host echo from an allow-list) |
| `src/app/layout.tsx:21,24` `metadataBase`, `openGraph.url` | BUILD + LIT fallback | `https://dealeraddendums.com` |
| `src/lib/google/config.ts:31` `googleEnv.siteUrl` | BUILD + LIT fallback | `https://www.dealeraddendums.com` |
| `src/lib/hubspot-chat/config.ts` `siteUrl` | BUILD | `NEXT_PUBLIC_SITE_URL` |
| `NEXT_PUBLIC_SITE_URL` readers (11 total), incl. `lead-confirm.ts` (confirm-link host), `blog/*`, `privacy`, `terms`, `reputation/*` | BUILD | email links + canonicals |
| `DA_PLATFORM_URL` (provisioning target) | ENV | `https://app.dealeraddendums.com` |
| `src/app/api/leads/pending-confirmation/route.ts:54` | LIT | `INTERNAL_EMAIL = '%@dealeraddendums.com'` (internal-lead filter) |
| `hubspot-app/src/app/app-hsmeta.json:11,39` | LIT | HubSpot chat app redirect + support email (DA-only feature) |
| `public/robots.txt` | LIT | check sitemap host |

### 1.2 Brand copy (name, claims, voice)
44 files in `src/` contain "DealerAddendums"/"Dealer Addendums". Heaviest:
`lib/personalization.ts` (11 — every hero variant, "1,600+ dealers since 2014"),
`app/blog/[slug]/page.tsx` (8), `app/blog/page.tsx` (6), `api/reputation/requests/send` (6),
`components/marketing/LayoutA.tsx` (5), `app/layout.tsx` (5 — title/description/OG/Twitter),
`TestimonialsSection`, `ChatWidget`, `api/blog-generate` (4 — AI prompt), `gbp.ts`,
`analyst/snapshot.ts`, `SettingsForm`, `AppSection`, `LegalShell` (3 each), and ~30 files with 1–2.

Also brand-bearing, not just a name swap:
- **AI prompts / corpus:** `lib/brand-corpus.ts`, `lib/hero-engine.ts`, `api/blog-generate`, `api/ai-copy`,
  `api/insights`, `analyst/analyze.ts`, `ads-analyst/analyze.ts`, `api/chat/route.ts` (chatbot persona).
- **Keyword maps:** `src/middleware.ts:6-16` `STATIC_TERMS` (dealer/addendum keywords) and the term→variant
  map in `lib/personalization.ts`. These are content, not config — they go in the brand's content pack.
- **Marketing sections:** `components/marketing/*` (Hero, Features, Restyler, App, CTA, Testimonials, LoginMenu
  → links to DA 4.0/5.0 login). OYA needs its own section set or a brand-specific page composition.
- **Content files:** `content/posts` (5), `content/lp` (3), `content/legal` (privacy/terms name "DealerAddendums LLC").
  Keystatic is `storage: local` with fixed paths → needs `content/{brand}/…`.
- **Logo/images:** `public/images/*`, `api/og/route.ts` (OG image text, 2 hits).
- **Colors:** no brand palette in `tailwind.config.ts`; colors are inline in components / `globals.css`.
  Brand colors must become CSS variables set from brand config.
- **Cookies:** 17 cookies prefixed `da_` (`da_fs`, `da_attribution`, `da_admin_auth`, `da_google_oauth_state`, …).
  Host-scoped already, so not a leak — rename optional, keep names to avoid breaking DA sessions.

### 1.3 Analytics / Google identifiers
| Item | Current DA value | Where |
|---|---|---|
| GTM container | `GTM-KMPMT33Q` | `NEXT_PUBLIC_GTM_ID` (BUILD) → `app/layout.tsx:11`; comment in `lib/ga4-mp.ts:4` |
| GA4 MP stream | `G-22M57J2LLS` | `GA4_MEASUREMENT_ID` (ENV) + `NEXT_PUBLIC_GA4_MEASUREMENT_ID` (BUILD) → `lib/attribution.ts` |
| GA4 GTM stream | `G-NB7NWLQG5D` | only in GTM + comments (`lib/attribution.ts:89`) |
| GA4 property | `413858087` | `GA4_PROPERTY_ID` (ENV) → `lib/google/config.ts:28` |
| GA4 MP secret | — | `GA4_MP_API_SECRET` (ENV), stream-scoped |
| Google Ads | `AW-832693330` (conv label `CDZFCPi5rNYbENLIh40D`) | lives in GTM only; `GOOGLE_ADS_CUSTOMER_ID` / `_LOGIN_CUSTOMER_ID` (ENV, optional) |
| GSC property | `sc-domain:dealeraddendums.com` | `GSC_SITE_URL` (ENV, optional; `gsc.ts` derives `sc-domain:${host}` from site URL) |
| PostHog | key + host | `NEXT_PUBLIC_POSTHOG_KEY/HOST` (BUILD) → `PostHogProvider.tsx`, `lib/analytics.ts` |
| Turnstile | site key / secret | `NEXT_PUBLIC_TURNSTILE_SITE_KEY` (BUILD) → `Turnstile.tsx`; secret ENV (site keys are hostname-bound) |
| GBP location | `GBP_LOCATION_NAME` | ENV, DA-only (Reputation) |

### 1.4 OAuth
| Item | Value / location |
|---|---|
| Google OAuth client | `GOOGLE_OAUTH_CLIENT_ID/SECRET` (ENV) — one client, redirect registered for DA only |
| Redirect URI | built in `lib/google/config.ts:104-106` as `${siteUrl}/api/google/oauth/callback` = `https://www.dealeraddendums.com/api/google/oauth/callback`; `oauth/start/route.ts:24` and `callback/route.ts:35` force the www host |
| Token encryption key | `GOOGLE_TOKEN_ENC_KEY` (ENV) |
| GBP OAuth (separate) | `GOOGLE_CLIENT_ID/SECRET/REDIRECT_URI` (ENV, DA-only) |
| HubSpot chat OAuth | `hubspot-chat/config.ts:54` `${siteUrl}/api/hubspot-chat/oauth/callback` (DA-only) |

### 1.5 Supabase
| Item | Value / location |
|---|---|
| Marketing project | `huqohncglbshwuzeguvb` via `NEXT_PUBLIC_SUPABASE_URL` (BUILD) + `SUPABASE_SERVICE_ROLE_KEY` + anon key |
| Client construction | `src/lib/supabase.ts` — **module-level singletons** `supabase` / `supabaseAnon` created at import. Every caller imports the singleton → this is the single biggest refactor (needs `getSupabase(brand)`). |
| Literal ref in code | `lib/experiments.ts:369`, `lib/analyst/store.ts:41`, `lib/ads-analyst/store.ts:28` (error messages); header comment of every migration |
| DA Platform (read-only) | `DA_PLATFORM_SUPABASE_URL/SERVICE_KEY` = `byouefbebqgffhtfdggu` — DA-only (Reputation dealer segments) |

### 1.6 Email / SMTP sender
| Where | Value |
|---|---|
| `api/leads/route.ts:234-236` | from `noreply@dealeraddendums.com`, to `LEAD_NOTIFY_EMAIL` ‖ `allan@dealeraddendums.com` |
| `api/chat/route.ts:111-113` | same pair |
| `api/reputation/feedback/route.ts:8` | `ALERT_RECIPIENTS = ['allan@…','alex@…']` (LIT) |
| `api/reputation/requests/send` | campaigns from `hello@dealeraddendums.com` (per docs/reputation.md) |
| Support address (LIT) | `confirm/[token]/ConfirmButton.tsx:31`, `blog/page.tsx:361`, `blog/[slug]/page.tsx:367`, `api/leads/confirm/route.ts:24,40,42`, legal content |
| Provider | Mandrill (`MANDRILL_API_KEY`); `.env.example` still lists `RESEND_API_KEY` (stale) |

### 1.7 Runtime / deploy
| Item | Value / location |
|---|---|
| PM2 app name | `da-marketing` — `ecosystem.config.js:3`, `deploy.sh:20` |
| Port | `3020` — `package.json:6,8`, `ecosystem.config.js:5`, `deploy.sh:22` |
| Box path | `/home/ubuntu/da-marketing-os` — `ecosystem.config.js:6`, `deploy.sh:21` |
| Admin auth | single `ADMIN_PASSWORD` (ENV) compared to `da_admin_auth` cookie — `admin/page.tsx:10`, `api/admin-auth` |
| Cron auth | `DA_CRON_KEY` (ENV) — `api/cron/{ads-results,reconcile-conversions,sync-reviews}`, `insights`, `social-publish` |
| Other secrets | `MARKETING_WEBHOOK_SECRET`, `SELF_SERVE_API_KEY`, `HUBSPOT_*` (10), `SLACK_*`, `BUFFER_*` (+3 profile ids), `ANTHROPIC_API_KEY`, `HERO_*` |

### 1.8 Things that silently break multi-tenancy (not literals, but must change)
1. **`NEXT_PUBLIC_*` is inlined at build.** 17 files read it. "Same Docker image" is impossible
   until GTM/GA4/PostHog/Turnstile/Supabase-anon/site-URL come from brand config passed from the
   server (layout → props / a `<BrandProvider>`), not `process.env.NEXT_PUBLIC_*`.
2. **Static pages.** `blog/page.tsx`, `blog/[slug]`, `privacy`, `terms` (and anything else without
   `force-dynamic`) are prerendered once, so they'd bake in one brand. They must read `headers()` (→ dynamic)
   or be keyed by brand.
3. **Process-level caches keyed without brand:** `lib/google/oauth.ts:183` `cachedAccess` (one Google
   access token — would serve DA's token to OYA!), `lib/google/cache.ts:14`, `lib/hero-engine.ts:253`,
   `lib/rate-limit.ts:2`, `lib/analyst/store.ts:54`, `lib/ads-analyst/store.ts:8`, `hubspot-chat/oauth.ts:102`,
   `hubspot-chat/tickets.ts:17`, `chat-crm-log.ts:117`. All need a brand prefix on the key.
4. **Module-level config objects** evaluated at import: `googleEnv` (`google/config.ts`),
   `adsWritesEnabled` (`google/ads-write.ts:29`), `DA_PLATFORM_CONNECTED`, `hubspotChatEnv`. Must become
   `getX(brand)` functions.
5. **Middleware** (`src/middleware.ts`) is where brand should be resolved (Host → `x-brand` request header),
   but it runs on the edge runtime — brand config must be a plain importable object, no Node APIs.
6. **Crons** run with a shared `DA_CRON_KEY` and no brand — each cron call must target a brand
   (host-addressed URL, or `?brand=` validated against the key).

### 1.9 Features that are DA-only (feature flags in brand config)
Self-serve trial provisioning into DA Platform (`DA_PLATFORM_URL`, `SELF_SERVE_API_KEY`, converted-join),
Reputation Manager (GBP, DA Platform Supabase dealer segments, review campaigns), HubSpot chat bridge +
tickets, Restyler/App sections, DA 4.0/5.0 login menu, Buffer social profiles. OYA starts with: lead capture,
UTM personalization, A/B, dynamic hero, blog generation, admin Analytics/Ads/SEO, analyst.

---

## 2. Data isolation — what's already done vs. to do
- **Drift fix carried forward: already in repo.** `010_lead_confirmation.sql` captures the hand-applied
  columns + RLS on the 11 older tables. Build log says 001–011 diffed to zero against prod on 2026-09-08.
- **RLS on `hero_cache` / `generated_variations`: already done** in `011_rls_hero_tables.sql`, applied to prod.
  Cross-check today: every `create table` in 001–020 has a matching `enable row level security`, so no gaps.
- **To do:** a fresh oya project must be built by replaying 001–020 in order. I'll verify that on a scratch
  Postgres (same method as 010) before touching the new project. Then strip the `huqohncglbshwuzeguvb` ref
  from migration headers and the 3 code error messages (→ "this brand's Supabase project").
- `google_connection` is a **singleton table** (`singleton` unique index, `009:36`). The spec says "one
  google_connections row per brand". With **separate Supabase projects per brand** the singleton stays
  correct as-is: one row per project = one per brand. Recommend keeping it rather than adding a
  `brand` column. *Decision needed — see §5.*

## 3. Proposed change sequence (after approval)
1. `config/brands/{types,da,oya}.ts` + `lib/brand.ts` (`resolveBrand(host)`; unknown host → 404 in prod,
   `da` in dev). Env secrets are namespaced per brand: `DA__SUPABASE_SERVICE_ROLE_KEY`,
   `OYA__GOOGLE_OAUTH_CLIENT_SECRET`, … with public ids (GTM/GA4/GSC/Ads/domain/colors) in the TS file.
   Brand comes from Host only; env only supplies that brand's secrets.
2. Middleware sets `x-brand`; `getBrand()` server helper reads it; `<BrandProvider>` feeds the client.
3. Replace `NEXT_PUBLIC_*` reads with brand config (DA values identical → zero behavior change for DA).
4. `getSupabase(brand)` (memoized per brand); migrate all importers of `supabase`.
5. Brand-key every in-process cache/lock in §1.8.3; turn module-level configs into `getX(brand)`.
6. Google: per-brand OAuth client, redirect `https://{brand.domain}/api/google/oauth/callback`,
   per-brand `GOOGLE_TOKEN_ENC_KEY`; `adsWritesEnabled(brand)` = `{BRAND}__ADS_WRITES_ENABLED === 'true'`
   (default false); `MAX_MUTATIONS_PER_BATCH` from brand config (25 for both).
7. Copy/content: move copy, keyword maps, AI prompt corpus, sections and `content/` into brand packs;
   `next.config.js` origins/CORS from the brand list.
8. Feature flags gate DA-only routes (404 for oya) and admin tabs.
9. `Dockerfile` (Next standalone, port 3000) for ECS; DA keeps PM2/`deploy.sh` unchanged.
10. Playwright parity suite (§4); DA must pass against today's prod **before** step 3 lands and after every step.

## 4. Parity suite (Playwright), run per brand via base URL
Lead capture (submit → pending confirmation → confirm link; Turnstile in test mode, provisioning stubbed
for da staging) · UTM personalization (`?utm_term=` → expected headline per brand) · A/B (`da_layout`/`da_hero_ab`
assignment sticky + `ab_events` row) · blog generation (admin generate → draft saved, brand name in output,
other brand's name absent) · admin Analytics / Ads / SEO tabs render connected or "not connected", never error ·
cross-brand isolation (oya admin cannot see da leads; Google status shows each brand's own account).

## 5. Decisions for Allan before code changes
1. `google_connection`: keep the singleton per project (recommended) or add a `brand` column?
2. Brand secrets: namespaced env vars (recommended; on ECS from Secrets Manager in us-west-2) vs. one JSON secret per brand?
3. Admin auth: separate `ADMIN_PASSWORD` per brand (recommended), or shared?
4. OYA copy, logo, colors, legal entity name: who provides them? I'll scaffold placeholders.
5. The repo is at `~/Sites/DA-Platform-Suite/da-marketing-os` (the brief said `~/da-marketing`). Is this the right repo?

## 6. Manual setup for oya (you)
- **GA4:** new property for ownyourapp.ai + web stream; Measurement Protocol API secret **on the same stream GTM sends to** (avoids DA's two-stream trap). Send: property id, measurement id, MP secret.
- **GTM:** new web container with a GA4 config tag + `sign_up` trigger → GA4 event + Ads conversion. Send: `GTM-…`.
- **Google Ads:** account (or child under an MCC) + a conversion action. Send: customer id, MCC id if any, conversion id/label.
- **Search Console:** domain property `sc-domain:ownyourapp.ai` (DNS TXT in Route 53).
- **Google Cloud OAuth client** (Web): redirect `https://www.ownyourapp.ai/api/google/oauth/callback`; consent screen with the same scopes as DA; add ownyourapp.ai as an authorized domain; test users while unverified.
- **Supabase:** new project for oya (region close to us-west-2). Send: URL, anon key, service-role key. I apply 001–020.
- **Sender domain:** verify ownyourapp.ai in Mandrill (SPF/DKIM/DMARC records in Route 53); decide sender addresses (noreply@ / support@ / lead-notify recipient).
- **Turnstile:** site key for ownyourapp.ai (keys are hostname-bound). **PostHog:** reuse the project with a `brand` property, or a new project.
- **AWS (us-west-2, control-plane account):** confirm the shared ALB + cluster names, the Route 53 hosted zone for ownyourapp.ai, and permission to issue the ACM cert (www + apex) via DNS validation.
- Generate `OYA__GOOGLE_TOKEN_ENC_KEY` (`openssl rand -base64 32`), `OYA__ADMIN_PASSWORD`, `OYA__CRON_KEY`.
