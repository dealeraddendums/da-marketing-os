// Layer 0 — email confirmation before provisioning.
//
// /api/leads saves the lead and sends a confirmation email; nothing is
// provisioned until the applicant clicks through. That single step is what
// deterministically kills the bot-signup class: an address nobody monitors
// (bob11@wshu.net, alice0105@virgilian.com on 2026-09-03) can never confirm,
// and a real dealer pays one extra click.
//
// The confirmation LINK opens a page whose button POSTs. A GET that provisions
// would let an email link scanner create a dealership by prefetching — the same
// failure mode that made DA Platform's migration invites code-based.

import { randomBytes, createHash } from 'node:crypto'
import { sendMandrillEmail } from '@/lib/mandrill'
import { supabase } from '@/lib/supabase'
import { sendGa4Event } from '@/lib/ga4-mp'

export interface ProvisionOutcome {
  status: 'provisioned' | 'existing' | 'pending_review' | 'after_hours' | 'rejected' | 'failed' | 'skipped'
    // One-email flow (2026-11-01): the platform gate passed and emailed the
    // 8-digit setup code — nothing is provisioned until the applicant enters it.
    | 'code_sent'
  dealer_id?: string | null
  group_id?: string | null
  message?: string
}

export function newConfirmToken(): string {
  return randomBytes(32).toString('hex')
}

export function confirmUrl(token: string): string {
  const base = (process.env.NEXT_PUBLIC_SITE_URL || 'https://www.dealeraddendums.com').replace(/\/$/, '')
  return `${base}/confirm/${token}`
}

export async function sendConfirmationEmail(args: {
  email: string; name: string; dealership: string; token: string
}): Promise<void> {
  const url = confirmUrl(args.token)
  const first = args.name.trim().split(' ')[0] || 'there'
  await sendMandrillEmail({
    from_email: 'noreply@dealeraddendums.com',
    from_name: 'DealerAddendums',
    to: [{ email: args.email, name: args.name }],
    subject: 'Confirm your email to start your DealerAddendums trial',
    html: `
      <div style="font-family: Roboto, Arial, sans-serif; font-size:14px; color:#333; max-width:600px;">
        <div style="background:#2a2b3c;padding:16px 24px;border-radius:6px 6px 0 0;">
          <span style="background:#ffa500;color:#2a2b3c;font-weight:700;font-size:11px;padding:3px 8px;border-radius:4px;letter-spacing:.08em;">DA</span>
          <span style="color:#fff;font-size:14px;margin-left:10px;">Confirm your email</span>
        </div>
        <div style="border:1px solid #e0e0e0;border-top:none;padding:24px;border-radius:0 0 6px 6px;">
          <p>Hi ${first},</p>
          <p>Thanks for starting a free trial for <strong>${args.dealership}</strong>. Confirm your email address and we'll set up your account.</p>
          <p style="margin:24px 0;">
            <a href="${url}" style="background:#1976d2;color:#fff;padding:12px 22px;border-radius:4px;text-decoration:none;font-weight:600;">Confirm my email</a>
          </p>
          <p style="font-size:12px;color:#888;">If the button doesn't work, paste this into your browser:<br>${url}</p>
          <p style="font-size:12px;color:#888;">Didn't sign up? You can ignore this email — nothing was created.</p>
        </div>
      </div>`,
  })
}

/**
 * Server-to-server call into DA Platform to provision the Trial dealer/group.
 * DA Platform owns HubSpot + the onboarding invite, AND the signup gate — so
 * this maps its gate responses onto an outcome the UI can explain:
 *
 *   201 → provisioned          202 → pending_review (held for a human)
 *   403 + afterHours → after_hours   429/400 → rejected
 */
export async function provisionInDaPlatform(payload: {
  name: string
  email: string
  dealership: string
  phone: string | null
  zip: string | null
  /** Enrichment-confirmed address fields (optional). */
  address?: string | null
  city?: string | null
  state?: string | null
  /** 'partner' = Partner/Reseller tab → restyler group + first rooftop. */
  accountKind: 'single' | 'group' | 'partner'
  groupName?: string
  attribution: Record<string, string | null>
  sourceIp?: string | null
  websiteUrl?: string | null
  brand?: string | null
  /** marketing_leads.id — the platform echoes it back on /api/leads/code-verified. */
  leadId?: string | null
}): Promise<ProvisionOutcome> {
  const base = process.env.DA_PLATFORM_URL
  const key = process.env.SELF_SERVE_API_KEY
  if (!base || !key) return { status: 'skipped' }

  const controller = new AbortController()
  // The platform's AI gate has its own 8s ceiling; allow headroom over it.
  const timer = setTimeout(() => controller.abort(), 20_000)
  try {
    const res = await fetch(`${base.replace(/\/$/, '')}/api/self-serve/signup`, {
      method: 'POST',
      headers: {
        'Content-Type': 'application/json',
        'X-API-Key': key,
        // The applicant's real browser IP — this box sits directly on EC2, so
        // it is the only place that sees it. The platform's rate-limit ledger
        // keys on this, not on our server address.
        ...(payload.sourceIp ? { 'X-Signup-Client-IP': payload.sourceIp } : {}),
      },
      body: JSON.stringify(payload),
      signal: controller.signal,
    })
    const data = (await res.json().catch(() => ({}))) as {
      existing?: boolean; pending?: boolean; afterHours?: boolean; codeSent?: boolean
      dealer_id?: string; group_id?: string; message?: string; error?: string
    }
    if (res.status === 202 || data.pending) {
      // Held for human review. The platform still emailed the setup code
      // (entering it proves address ownership for the reviewer), so the
      // browser-facing copy is identical to code_sent — a probe can't read the
      // AI verdict off the form.
      return { status: 'pending_review', message: data.message }
    }
    if (res.status === 403 && data.afterHours) {
      return { status: 'after_hours', message: data.error }
    }
    if (res.status === 429 || res.status === 400) {
      console.warn('[leads] provisioning rejected by gate:', res.status, data.error)
      return { status: 'rejected', message: data.error }
    }
    if (!res.ok) {
      console.error('[leads] provisioning HTTP', res.status)
      return { status: 'failed' }
    }
    if (data.existing) return { status: 'existing' }
    // One-email flow: gate passed → the setup-code email went out; the account
    // is created when the applicant enters the code on the platform.
    if (data.codeSent) return { status: 'code_sent' }
    return { status: 'provisioned', dealer_id: data.dealer_id ?? null, group_id: data.group_id ?? null }
  } catch (err) {
    console.error('[leads] provisioning call failed:', err instanceof Error ? err.message : err)
    return { status: 'failed' }
  } finally {
    clearTimeout(timer)
  }
}

export interface LeadRow {
  id: string
  name: string
  email: string
  dealership: string
  phone: string | null
  zip: string | null
  address?: string | null // migration 022; absent on older leads
  city?: string | null
  state?: string | null
  website_url?: string | null // migration 020; absent on older leads
  brand?: string | null // Phase 6c; absent on older leads
  account_kind: string | null
  source_ip: string | null
  confirmed_at: string | null
  utm_source: string | null
  utm_medium: string | null
  utm_campaign: string | null
  utm_term: string | null
  utm_content: string | null
  gclid: string | null
  referrer: string | null
  landing_page: string | null
  ga_client_id?: string | null
  ga_session_id?: string | null
  ab_home?: string | null // Home B layout bucket (migration 027); absent on older leads
  ab_home_fla?: string | null // Features/Logos/Android bucket (migration 031); absent on older leads
  ab_home_hs?: string | null // Home HS bucket (migration 032); absent on older leads
}

/**
 * Send the GA4 `trial_signup` conversion.
 *
 * Fired HERE — at email confirmation — and nowhere else, because that is the
 * only moment a trial signup is real. The pre-existing `signup_completed`
 * dataLayer push fires on form SUBMIT, which is why Google Ads has been
 * counting unconfirmed submissions (including the 2026-09-03 bot signups) as
 * conversions; see CLAUDE-da-marketing-os.md → Tracking.
 *
 * Uses the client/session ids captured in the originating session, so the
 * conversion attributes to the channel that earned it rather than to the email
 * client the confirmation click came from.
 *
 * NO PII: GA4 receives a truncated hash of the lead id, never the email,
 * name or dealership.
 */
export async function fireTrialSignupForLead(lead: LeadRow, outcome: ProvisionOutcome): Promise<void> {
  return fireTrialSignup(lead, outcome)
}

async function fireTrialSignup(lead: LeadRow, outcome: ProvisionOutcome): Promise<void> {
  const leadHash = createHash('sha256').update(lead.id).digest('hex').slice(0, 16)
  const res = await sendGa4Event({
    name: 'trial_signup',
    clientId: lead.ga_client_id || null,
    sessionId: lead.ga_session_id || null,
    fallbackSeed: `lead:${lead.id}`,
    params: {
      lead_id_hash: leadHash,
      source_page: lead.landing_page || '/',
      account_kind: lead.account_kind || 'single',
      provision_status: outcome.status,
      // Carried as params so signups can be broken down in explorations even
      // though Measurement Protocol does not rewrite session attribution.
      lead_utm_source: lead.utm_source || '(none)',
      lead_utm_medium: lead.utm_medium || '(none)',
      lead_utm_campaign: lead.utm_campaign || '(none)',
      lead_is_paid: lead.gclid ? 'true' : 'false',
      // Makes it visible in GA4 when attribution had to be synthesised, so an
      // unattributed conversion is never mistaken for a Direct one.
      attribution_recovered: lead.ga_client_id ? 'true' : 'false',
      // Home B layout bucket, persisted on the lead at form submission — the
      // cookie is unavailable here (different session, email-client click).
      ab_home: lead.ab_home || '(none)',
      ab_fla: lead.ab_home_fla || '(none)',
      ab_hs: lead.ab_home_hs || '(none)',
    },
  })
  console.log(
    `[trial-signup] lead=${leadHash} sent=${res.sent} attributed=${res.attributed}` +
    `${res.reason ? ` reason=${res.reason}` : ''}`,
  )
}

/** Consume the token, mark the lead confirmed, then provision. Single-use:
 *  the UPDATE clears confirm_token with a token predicate, so a re-click (or a
 *  scanner racing the user) can't provision twice. */
export async function confirmAndProvision(token: string): Promise<
  { ok: false; reason: 'invalid' | 'error' } | { ok: true; outcome: ProvisionOutcome; lead: LeadRow }
> {
  const { data: lead } = await supabase
    .from('marketing_leads')
    .select('*')
    .eq('confirm_token', token)
    .maybeSingle<LeadRow>()
  if (!lead) return { ok: false, reason: 'invalid' }

  const { data: claimed, error: claimErr } = await supabase
    .from('marketing_leads')
    .update({ confirmed_at: new Date().toISOString(), confirm_token: null })
    .eq('confirm_token', token)
    .select('id')
    .maybeSingle<{ id: string }>()
  if (claimErr || !claimed) return { ok: false, reason: 'invalid' }

  const attribution: Record<string, string | null> = {
    utm_source: lead.utm_source, utm_medium: lead.utm_medium, utm_campaign: lead.utm_campaign,
    utm_term: lead.utm_term, utm_content: lead.utm_content, gclid: lead.gclid,
    referrer: lead.referrer, landing_page: lead.landing_page,
  }
  const accountKind: 'single' | 'group' | 'partner' =
    lead.account_kind === 'group' ? 'group' : lead.account_kind === 'partner' ? 'partner' : 'single'

  const outcome = await provisionInDaPlatform({
    name: lead.name, email: lead.email, dealership: lead.dealership,
    phone: lead.phone, zip: lead.zip,
    address: lead.address ?? null, city: lead.city ?? null, state: lead.state ?? null,
    accountKind,
    groupName: accountKind !== 'single' ? lead.dealership : undefined,
    attribution, sourceIp: lead.source_ip,
    websiteUrl: lead.website_url ?? null,
    brand: lead.brand ?? null,
    leadId: lead.id,
  })

  await supabase
    .from('marketing_leads')
    .update({
      da_dealer_id: outcome.dealer_id ?? null,
      da_group_id: outcome.group_id ?? null,
      provision_status: outcome.status,
    })
    .eq('id', lead.id)

  // The conversion. Awaited (it is a sub-second POST) so the send is logged
  // before the response returns, but wrapped so analytics can never turn a
  // successful signup into a failed one.
  //
  // Sent for every outcome that means "a real person proved they own this
  // address": provisioned, existing, pending_review (held for a human, but the
  // signup itself is genuine), and code_sent (this legacy shim path proved
  // ownership via the old confirm link; confirmed_at is stamped above, so the
  // /api/leads/code-verified webhook will NOT double-fire later). NOT sent for
  // after_hours or rejected, which did not produce a trial.
  if (['provisioned', 'existing', 'pending_review', 'code_sent'].includes(outcome.status)) {
    try {
      await fireTrialSignup(lead, outcome)
    } catch (err) {
      console.error('[trial-signup] send failed:', err instanceof Error ? err.message : err)
    }
  }

  return { ok: true, outcome, lead }
}

// ── Resend ────────────────────────────────────────────────────────────────────
// Re-sends the confirmation email for a signup still sitting at
// `awaiting_confirmation`. Added 2026-09-03: NEXT_PUBLIC_SITE_URL had been set to
// the apex (legacy Apache, no /confirm route), so every confirmation email linked
// to a 404 and three signups stranded — one a real prospect. The link target was
// fixed, but there was no way to get a working link to people whose email had
// already gone out, and confirming on their behalf would defeat the whole point
// of Layer 0 (proving they own the address).
//
// Deliberately NON-ENUMERABLE: every outcome — unknown email, already confirmed,
// throttled, sent — returns the identical message, so this cannot be used to test
// which addresses have a pending signup.
//
// Throttled on `confirm_sent_at` in the DB, not in memory: the in-process limiter
// in lib/rate-limit.ts resets on restart (and is per-worker if this ever moves off
// fork mode), which is exactly how DA Platform's invite-resend doubles slipped
// through before it was moved onto a DB ledger.

export const RESEND_COOLDOWN_MS = 10 * 60_000

/** Generic reply used for EVERY outcome so nothing is revealed. */
export const RESEND_GENERIC_MESSAGE =
  "If that email has a signup waiting to be confirmed, we've just sent a fresh confirmation link. It can take a minute to arrive — check spam too."

export type ResendOutcome = 'sent' | 'throttled' | 'not_pending' | 'unknown' | 'error'

/**
 * Attempt a resend. The caller ALWAYS returns the same message regardless of the
 * outcome; the outcome is for server-side logging only.
 */
export async function resendConfirmation(rawEmail: string): Promise<ResendOutcome> {
  const email = rawEmail.trim().toLowerCase()
  if (!email) return 'unknown'

  const { data, error } = await supabase
    .from('marketing_leads')
    .select('id, email, name, dealership, confirm_token, confirm_sent_at, provision_status')
    .ilike('email', email)
    .order('created_at', { ascending: false })
    .limit(1)

  if (error) {
    console.error('[resend-confirmation] lookup failed:', error.message)
    return 'error'
  }
  const lead = data?.[0]
  if (!lead) return 'unknown'

  // One-email flow: the setup code lives on the platform, so a code-flow lead's
  // resend proxies there (the platform re-issues + re-mails it, with its own
  // DB cooldown). pending_review included — their code still confirms ownership.
  if (lead.provision_status === 'code_sent' || lead.provision_status === 'pending_review') {
    const base = process.env.DA_PLATFORM_URL
    const key = process.env.SELF_SERVE_API_KEY
    if (!base || !key) return 'error'
    try {
      const res = await fetch(`${base.replace(/\/$/, '')}/api/self-serve/resend-code`, {
        method: 'POST',
        headers: { 'Content-Type': 'application/json', 'X-API-Key': key },
        body: JSON.stringify({ email: lead.email }),
        signal: AbortSignal.timeout(8000),
      })
      if (!res.ok) return 'error'
      const data = (await res.json().catch(() => ({}))) as { outcome?: string }
      return data.outcome === 'throttled' ? 'throttled' : 'sent'
    } catch (err) {
      console.error('[resend-confirmation] platform code resend failed:', err instanceof Error ? err.message : err)
      return 'error'
    }
  }

  // Only signups actually waiting on confirmation. Anything already confirmed,
  // provisioned, queued for review or rejected must not trigger a new email.
  if (lead.provision_status !== 'awaiting_confirmation') return 'not_pending'

  // DB-backed cooldown.
  if (lead.confirm_sent_at) {
    const age = Date.now() - new Date(lead.confirm_sent_at).getTime()
    if (Number.isFinite(age) && age >= 0 && age < RESEND_COOLDOWN_MS) return 'throttled'
  }

  // Reuse the existing token so any earlier (working) link stays valid; mint one
  // only if the row somehow has none.
  let token = lead.confirm_token
  if (!token) {
    token = newConfirmToken()
    const { error: tokErr } = await supabase
      .from('marketing_leads')
      .update({ confirm_token: token })
      .eq('id', lead.id)
    if (tokErr) {
      console.error('[resend-confirmation] could not store a new token:', tokErr.message)
      return 'error'
    }
  }

  try {
    await sendConfirmationEmail({
      email: lead.email,
      name: lead.name || '',
      dealership: lead.dealership || 'your dealership',
      token,
    })
  } catch (err) {
    console.error('[resend-confirmation] send failed:', err instanceof Error ? err.message : err)
    return 'error'
  }

  // Stamp only after a successful send, so a Mandrill failure doesn't start the
  // cooldown and lock the applicant out of retrying.
  const { error: stampErr } = await supabase
    .from('marketing_leads')
    .update({ confirm_sent_at: new Date().toISOString() })
    .eq('id', lead.id)
  if (stampErr) console.error('[resend-confirmation] stamp failed:', stampErr.message)

  return 'sent'
}
