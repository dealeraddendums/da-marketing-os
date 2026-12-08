import { NextRequest, NextResponse } from 'next/server'
import { rateLimit } from '@/lib/rate-limit'
import {
  AB_HOME_COOKIE, AB_SEEN_COOKIE, AB_INTERNAL_COOKIE,
  AB_FLA_COOKIE, AB_FLA_SEEN_COOKIE,
  AB_HS_COOKIE, AB_HS_SEEN_COOKIE,
  abHomeOff, abFlaOff, abHsOff, incrementAbHomeStat, parseBucket,
} from '@/lib/ab-home'
import { abIsBot } from '@/lib/ab-bot'

export const dynamic = 'force-dynamic'

/**
 * POST /api/ab/seen — the beacon that makes a visitor COUNT.
 *
 * Middleware assignment keeps serving the variants (and increments only the
 * raw assigned counter); the first-party "visitors" metric is incremented
 * here, because reaching this endpoint requires executing our JS
 * (AbAssignmentTracker fires it alongside the ab_assignment dataLayer push) —
 * which the crawlers inflating the counts never do.
 *
 * Deliberately boring, like /api/track/form-start: no body is read, the bucket
 * comes only from the server-set da_ab_home cookie, and the answer is always
 * 204 so it can't be used as an oracle. Guards, in order:
 *   - per-IP rate limit (a script can't pump the counter)
 *   - bot headers (UA regex / missing Accept-Language — belt over the
 *     middleware's braces, for a JS-capable crawler that landed pre-deploy)
 *   - da_ab_internal: team browsers (ever used a ?variant= preview) never count
 *   - da_ab_seen: one count per browser per 24h, enforced by cookie
 */
export async function POST(req: NextRequest) {
  const done = new NextResponse(null, { status: 204 })

  const ip = req.headers.get('x-forwarded-for')?.split(',')[0]?.trim() || 'unknown'
  if (!rateLimit(`abseen:${ip}`, 10, 60_000)) return done

  if (abIsBot(req.headers.get('user-agent'), req.headers.get('accept-language'))) return done
  if (req.cookies.get(AB_INTERNAL_COOKIE)?.value) return done // team preview browser

  // One beacon, every RUNNING experiment counted independently — each with its
  // own assignment cookie and its own 24h "already counted" cookie, so an
  // ended test's counters stay frozen while a running one keeps counting.
  const counted = new NextResponse(null, { status: 204 })
  let any = false

  // Home B layout test (da_ab_home / da_ab_seen)
  if (!abHomeOff()) {
    const bucket = parseBucket(req.cookies.get(AB_HOME_COOKIE)?.value)
    if (bucket && !req.cookies.get(AB_SEEN_COOKIE)?.value) {
      void incrementAbHomeStat(bucket, 'visitors')
      counted.cookies.set(AB_SEEN_COOKIE, '1', {
        maxAge: 60 * 60 * 24, // 24h — "once per cookie per 24h"
        httpOnly: true,
        sameSite: 'lax',
        secure: true,
        path: '/',
      })
      any = true
    }
  }

  // Features/Logos/Android layout test (da_ab_fla / da_ab_fla_seen)
  if (!abFlaOff()) {
    const bucket = parseBucket(req.cookies.get(AB_FLA_COOKIE)?.value)
    if (bucket && !req.cookies.get(AB_FLA_SEEN_COOKIE)?.value) {
      void incrementAbHomeStat(bucket, 'visitors', 'home_fla')
      counted.cookies.set(AB_FLA_SEEN_COOKIE, '1', {
        maxAge: 60 * 60 * 24,
        httpOnly: true,
        sameSite: 'lax',
        secure: true,
        path: '/',
      })
      any = true
    }
  }

  // Home HS layout test (da_ab_hs / da_ab_hs_seen)
  if (!abHsOff()) {
    const bucket = parseBucket(req.cookies.get(AB_HS_COOKIE)?.value)
    if (bucket && !req.cookies.get(AB_HS_SEEN_COOKIE)?.value) {
      void incrementAbHomeStat(bucket, 'visitors', 'home_hs')
      counted.cookies.set(AB_HS_SEEN_COOKIE, '1', {
        maxAge: 60 * 60 * 24,
        httpOnly: true,
        sameSite: 'lax',
        secure: true,
        path: '/',
      })
      any = true
    }
  }

  return any ? counted : done
}
