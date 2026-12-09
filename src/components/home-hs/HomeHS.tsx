// Home HS — faithful rebuild of the pre-2026 (HubSpot-era) homepage as A/B
// variant B of the 'home_hs' experiment.
//
// The markup in home-hs-body.html is the ORIGINAL site's own template markup
// (recovered from the legacy apex page, which predates HubSpot), patched to
// the content of the last HubSpot-era capture (2026-06-18) — no HubSpot
// scripts, tracking or hs_cos wrappers were carried over. Its Bootstrap-era
// stylesheet is scoped under .hs-home (public/home-hs/css/home-hs.css) so it
// cannot restyle the shared CTASection (the live trial form + footer) that the
// page renders after this component. Interactivity (tabs, nav collapse,
// lightbox) is public/home-hs/js/home-hs.js — small vanilla JS, no jQuery.
//
// The old signup form was deliberately NOT rebuilt: both variants convert
// through the same CTASection form (Turnstile + /api/leads), so the
// experiment measures the page, not the form.
//
// "Our Numbers" band: dealers + printed-yesterday come LIVE from
// app.dealeraddendums.com/api/marketing/stats (aggregates only, cached 1h via
// Next's fetch cache). If the fetch fails we fall back to values measured
// 2026-12-08 and the band title gains an "as of" date so frozen numbers are
// never presented as current. The other two tiles are rounded all-time claims
// ("Over 3.5 Million" addendums printed, "Over $3 Billion" in added products)
// substantiated in da-ops changelog 2026-12-08.

import { readFileSync } from 'fs'
import path from 'path'

let cached: string | null = null
function bodyHtml(): string {
  if (cached === null) {
    cached = readFileSync(
      path.join(process.cwd(), 'src/components/home-hs/home-hs-body.html'),
      'utf8',
    )
  }
  return cached
}

// Fallbacks: live values measured 2026-12-08 (1,410 paying + 62 independent
// trials; 3,556 documents printed Sun 2026-12-07 PT).
const FALLBACK = {
  title: 'Our Numbers — as of December 8, 2026',
  dealers: 'Over 1,400',
  printedYesterday: '3,556',
}

type Stats = {
  dealers: { paying: number; independentTrials: number; groupTrials: number }
  printedYesterday: { documents: number; addendums: number; dayPt: string }
}

async function fetchStats(): Promise<Stats | null> {
  const base = process.env.DA_PLATFORM_URL || 'https://app.dealeraddendums.com'
  try {
    const r = await fetch(`${base}/api/marketing/stats`, {
      next: { revalidate: 3600 },
    })
    if (!r.ok) return null
    const j = (await r.json()) as Stats
    if (!j?.dealers || !j?.printedYesterday) return null
    return j
  } catch {
    return null
  }
}

export default async function HomeHS() {
  const stats = await fetchStats()
  const nf = new Intl.NumberFormat('en-US')
  const html = bodyHtml()
    .replace(
      '__HS_NUMBERS_TITLE__',
      stats ? 'Our Numbers' : FALLBACK.title,
    )
    .replace(
      '__HS_DEALERS__',
      // Rounded DOWN to the nearest 100 as an "Over N" claim (Allan,
      // 2026-12-08): the tile stays true as the live count moves.
      stats
        ? `Over ${nf.format(Math.floor((stats.dealers.paying + stats.dealers.independentTrials) / 100) * 100)}`
        : FALLBACK.dealers,
    )
    .replace(
      '__HS_PRINTED_YESTERDAY__',
      stats ? nf.format(stats.printedYesterday.documents) : FALLBACK.printedYesterday,
    )
  return (
    <>
      {/* The original theme's Google fonts; the icon fonts are self-hosted
          under /home-hs/fonts (see the scoped stylesheet). */}
      <link
        rel="stylesheet"
        href="https://fonts.googleapis.com/css?family=Lato:300,300i,400,400i,700,700i,900,900i|Nunito:300,400,600,700,800,900|Poppins:300,400,500,600,700"
      />
      <link rel="stylesheet" href="/home-hs/css/home-hs.css" />
      <div className="hs-home" dangerouslySetInnerHTML={{ __html: html }} />
      <script src="/home-hs/js/home-hs.js" defer />
    </>
  )
}
