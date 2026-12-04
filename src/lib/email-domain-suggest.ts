// "Did you mean …?" for near-miss email domains on the trial signup form.
//
// Pure string work, no network: the platform gate's MX check is the real
// arbiter of deliverability — this only catches the obvious slips (gmial.com,
// hotmail.con, dealersddendums.com) BEFORE the submit burns a Turnstile token
// and a gate attempt. A suggestion is only ever offered, never applied
// automatically: dealers have arbitrary real domains we must not "correct".

const COMMON_DOMAINS = [
  'gmail.com', 'yahoo.com', 'hotmail.com', 'outlook.com', 'icloud.com',
  'aol.com', 'comcast.net', 'msn.com', 'live.com', 'att.net',
  'verizon.net', 'sbcglobal.net', 'bellsouth.net', 'cox.net', 'charter.net',
  'ymail.com', 'me.com', 'mail.com', 'protonmail.com', 'googlemail.com',
  'dealeraddendums.com',
] as const

/**
 * Optimal-string-alignment distance (Levenshtein + adjacent transposition),
 * capped: returns maxDist + 1 as soon as the result can't be <= maxDist.
 * Transpositions must count 1, or "gmial.com" sits at distance 2 and the
 * single most common typo shape needs a looser (riskier) threshold.
 */
export function osaDistance(a: string, b: string, maxDist: number): number {
  if (Math.abs(a.length - b.length) > maxDist) return maxDist + 1
  const rows: number[][] = []
  for (let i = 0; i <= a.length; i++) {
    rows[i] = [i]
    let rowMin = i
    for (let j = 1; j <= b.length; j++) {
      if (i === 0) { rows[0][j] = j; continue }
      const cost = a[i - 1] === b[j - 1] ? 0 : 1
      let v = Math.min(
        rows[i - 1][j] + 1,      // deletion
        rows[i][j - 1] + 1,      // insertion
        rows[i - 1][j - 1] + cost, // substitution
      )
      if (i > 1 && j > 1 && a[i - 1] === b[j - 2] && a[i - 2] === b[j - 1]) {
        v = Math.min(v, rows[i - 2][j - 2] + 1) // transposition
      }
      rows[i][j] = v
      if (v < rowMin) rowMin = v
    }
    if (i > 0 && rowMin > maxDist) return maxDist + 1
  }
  return rows[a.length][b.length]
}

/** Near-miss threshold: 1 edit for short domains, 2 for 10+ characters —
 *  tight enough that a real 7-char dealer domain is never "corrected". */
function thresholdFor(domain: string): number {
  return domain.length >= 10 ? 2 : 1
}

/**
 * Given a full email address, return the corrected address when its domain is
 * a near-miss of a well-known one, else null. Exact matches (already correct)
 * and anything not shaped like an email return null.
 */
export function suggestEmail(raw: string): string | null {
  const email = (raw ?? '').trim().toLowerCase()
  const m = email.match(/^([^\s@]+)@([^\s@]+\.[^\s@]+)$/)
  if (!m) return null
  const [, local, domain] = m
  if ((COMMON_DOMAINS as readonly string[]).includes(domain)) return null

  const maxDist = thresholdFor(domain)
  let best: { domain: string; dist: number } | null = null
  for (const candidate of COMMON_DOMAINS) {
    const d = osaDistance(domain, candidate, maxDist)
    if (d <= maxDist && (!best || d < best.dist)) best = { domain: candidate, dist: d }
    if (best?.dist === 1 && maxDist === 1) break
  }
  return best ? `${local}@${best.domain}` : null
}
