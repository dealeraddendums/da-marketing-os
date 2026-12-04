// Cloudflare Turnstile server-side verification.
//
// /api/leads calls verifyTurnstile() BEFORE any insert/provisioning. When
// TURNSTILE_SECRET_KEY is unset (local/dev) verification is skipped so signups
// still work without keys — matches the inert-when-unset pattern used for the
// other optional integrations. In production both keys are set, so a missing or
// failed token is rejected.

const SITEVERIFY_URL = 'https://challenges.cloudflare.com/turnstile/v0/siteverify'

/**
 * Browser-facing message for a failed verification, by siteverify error code.
 * Tokens are single-use: a submit that failed server-side validation already
 * consumed its token, so the retry's token comes back "timeout-or-duplicate".
 * The form resets the widget after every failed submit; this wording covers
 * the race where a stale tab submits before the fresh token lands, and keeps
 * the human-check error clearly distinguishable from field/email errors.
 */
export function turnstileClientMessage(error?: string): string {
  if (error && /timeout-or-duplicate/.test(error)) {
    return 'Your human-verification check expired — it has been refreshed, please press the button again.'
  }
  if (error === 'missing-token') {
    return "The human-verification check hasn't completed yet — give it a second, then try again."
  }
  return 'Could not verify you are human — please complete the challenge and try again.'
}

export async function verifyTurnstile(
  token: string | undefined | null,
  ip?: string | null,
): Promise<{ ok: boolean; skipped?: boolean; error?: string }> {
  const secret = process.env.TURNSTILE_SECRET_KEY
  if (!secret) return { ok: true, skipped: true } // not configured → don't block (dev)

  if (!token) return { ok: false, error: 'missing-token' }

  try {
    const form = new URLSearchParams()
    form.set('secret', secret)
    form.set('response', token)
    if (ip) form.set('remoteip', ip)

    const res = await fetch(SITEVERIFY_URL, {
      method: 'POST',
      headers: { 'Content-Type': 'application/x-www-form-urlencoded' },
      body: form,
    })
    const data = (await res.json()) as { success?: boolean; 'error-codes'?: string[] }
    if (data.success) return { ok: true }
    return { ok: false, error: (data['error-codes'] ?? ['verification-failed']).join(',') }
  } catch (err) {
    return { ok: false, error: err instanceof Error ? err.message : 'siteverify-error' }
  }
}
