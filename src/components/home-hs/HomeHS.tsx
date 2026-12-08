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

export default function HomeHS() {
  return (
    <>
      {/* The original theme's Google fonts; the icon fonts are self-hosted
          under /home-hs/fonts (see the scoped stylesheet). */}
      <link
        rel="stylesheet"
        href="https://fonts.googleapis.com/css?family=Lato:300,300i,400,400i,700,700i,900,900i|Nunito:300,400,600,700,800,900|Poppins:300,400,500,600,700"
      />
      <link rel="stylesheet" href="/home-hs/css/home-hs.css" />
      <div className="hs-home" dangerouslySetInnerHTML={{ __html: bodyHtml() }} />
      <script src="/home-hs/js/home-hs.js" defer />
    </>
  )
}
