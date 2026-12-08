// Home B layout A/B test — shared plumbing.
//
// The experiment: the existing homepage is variant A (the default and the
// control), the ChatGPT-designed `src/components/home-b/` page is variant B.
// middleware.ts assigns the bucket server-side (cookie `da_ab_home`, request
// header `x-ab-home`) so there is no client-side flicker; this module owns the
// names, the env knob, and the first-party counters the admin card reads.
//
// Flip the split by setting AB_HOME_B_PCT (0–100) in .env.production on the
// box and restarting PM2. 0 (the default) = everyone gets A; the override
// /?variant=B still works for previewing.

import { supabase } from '@/lib/supabase'

export type AbHomeBucket = 'A' | 'B'

export const AB_HOME_COOKIE = 'da_ab_home'
/** Request header middleware sets for the page to read via headers(). */
export const AB_HOME_HEADER = 'x-ab-home'
/** Set to '1' by middleware ONLY on the request that first assigned a bucket
 *  (not on bot traffic, not on ?variant= previews, not on returning visitors)
 *  — the page increments the first-party "assigned_raw" counter off it. */
export const AB_HOME_NEW_HEADER = 'x-ab-home-new'
export const AB_HOME_COOKIE_MAX_AGE = 60 * 60 * 24 * 30 // 30 days
/** Set by /api/ab/seen after a beacon-counted visit; while present (24h) the
 *  endpoint no-ops, so one browser counts at most one visitor per day. */
export const AB_SEEN_COOKIE = 'da_ab_seen'
/** Set by the ?variant= preview redirect (30d): this browser belongs to the
 *  team and must never be beacon-counted. */
export const AB_INTERNAL_COOKIE = 'da_ab_internal'

// ── "Home Features/Logos/Android" layout A/B (second test, 2026-12) ─────────
// Same mechanism, second slot: the Home B test's cookie, env knob, stats rows
// and marketing_leads.ab_home stay frozen (final results); this test has its
// own cookie, knob, lead column (ab_home_fla, migration 031) and stats rows
// (ab_home_stats experiment='home_fla'). middleware.ts mirrors these names
// (edge runtime — keep in sync). Preview: /?variant2=A|B.
export const AB_FLA_EXPERIMENT = 'home_fla'
export const AB_FLA_COOKIE = 'da_ab_fla'
export const AB_FLA_HEADER = 'x-ab-fla'
/** '1' only on the request that first assigned a Features/Logos/Android
 *  bucket — the page increments that experiment's assigned_raw off it. */
export const AB_FLA_NEW_HEADER = 'x-ab-fla-new'
/** Beacon-counted marker for THIS experiment (see /api/ab/seen); separate from
 *  da_ab_seen so one visit can count in whichever experiments are running. */
export const AB_FLA_SEEN_COOKIE = 'da_ab_fla_seen'

// ── "Home HS" layout A/B (third test, 2026-12) ──────────────────────────────
// Same mechanism, third slot: B is a faithful rebuild of the pre-2026
// (HubSpot-era) homepage (src/components/home-hs/). Own cookie, knob, lead
// column (ab_home_hs, migration 032) and stats rows (experiment='home_hs').
// middleware.ts mirrors these names (edge runtime — keep in sync).
// Preview: /?variant3=A|B.
export const AB_HS_EXPERIMENT = 'home_hs'
export const AB_HS_COOKIE = 'da_ab_hs'
export const AB_HS_HEADER = 'x-ab-hs'
/** '1' only on the request that first assigned a Home HS bucket. */
export const AB_HS_NEW_HEADER = 'x-ab-hs-new'
/** Beacon-counted marker for THIS experiment (see /api/ab/seen). */
export const AB_HS_SEEN_COOKIE = 'da_ab_hs_seen'

export function parseBucket(v: string | undefined | null): AbHomeBucket | null {
  return v === 'A' || v === 'B' ? v : null
}

/** AB_HS_B_PCT, clamped to 0–100; anything unparseable = 0 (all-A). */
export function abHsBPct(): number {
  const n = parseInt(process.env.AB_HS_B_PCT || '0', 10)
  if (!Number.isFinite(n)) return 0
  return Math.min(100, Math.max(0, n))
}

/** The Home HS test is OFF (draft, or ended): AB_HS_B_PCT=0. Same semantics
 *  as abHomeOff() — serve the control, freeze the counters. */
export function abHsOff(): boolean {
  return abHsBPct() === 0
}

/** AB_FLA_B_PCT, clamped to 0–100; anything unparseable = 0 (all-A). */
export function abFlaBPct(): number {
  const n = parseInt(process.env.AB_FLA_B_PCT || '0', 10)
  if (!Number.isFinite(n)) return 0
  return Math.min(100, Math.max(0, n))
}

/** The Features/Logos/Android test is OFF (draft, or ended): AB_FLA_B_PCT=0.
 *  Same semantics as abHomeOff() — serve the control, freeze the counters. */
export function abFlaOff(): boolean {
  return abFlaBPct() === 0
}

/** AB_HOME_B_PCT, clamped to 0–100; anything unparseable = 0 (all-A). */
export function abHomeBPct(): number {
  const n = parseInt(process.env.AB_HOME_B_PCT || '0', 10)
  if (!Number.isFinite(n)) return 0
  return Math.min(100, Math.max(0, n))
}

/** The experiment is OFF (ended, or never started): AB_HOME_B_PCT=0.
 *  Middleware serves every non-team browser the control (old B cookies
 *  included), and the beacon / form-start / lead-stamp paths below no-op so
 *  the recorded counters stay frozen at the final numbers. Raising the env
 *  knob again restarts the test with sticky cookies intact. */
export function abHomeOff(): boolean {
  return abHomeBPct() === 0
}

/**
 * First-party counter (table `ab_home_stats`, migration 027; keyed by
 * experiment since migration 031). Atomic via the `increment_ab_home_stat`
 * SQL function; fire-and-forget and swallow-on-error everywhere — analytics
 * must never break a page or a signup, and before the migration is applied
 * this simply logs once per call and moves on.
 */
export async function incrementAbHomeStat(
  bucket: AbHomeBucket,
  // visitors     = beacon-verified (client JS ran, once per browser per 24h)
  // assigned_raw = every middleware assignment, bots-that-pass-the-UA-gate
  //                included — the honest denominator for judging bot share
  metric: 'visitors' | 'form_start' | 'assigned_raw',
  experiment: 'home_b' | 'home_fla' | 'home_hs' = 'home_b',
): Promise<void> {
  try {
    const { error } = await supabase.rpc('increment_ab_home_stat', {
      p_bucket: bucket,
      p_metric: metric,
      p_experiment: experiment,
    })
    if (error) console.warn(`[ab-home] stat ${experiment}/${metric}/${bucket} not recorded: ${error.message}`)
  } catch (e) {
    console.warn('[ab-home] stat increment failed:', e instanceof Error ? e.message : e)
  }
}
