'use client'
import { useEffect, useImperativeHandle, useRef, forwardRef } from 'react'

// Cloudflare Turnstile widget. Renders only when NEXT_PUBLIC_TURNSTILE_SITE_KEY
// is set; otherwise renders nothing (dev) and the server skips verification.
// Calls onVerify with the token (or '' when it expires/errors) so the parent
// form can include it in the /api/leads POST.
//
// Tokens are SINGLE-USE: the server consumes one at siteverify on every submit,
// pass or fail. The ref handle's reset() re-runs the challenge for a fresh
// token — the parent form must call it after any failed submit, or the retry
// is sent with a dead token and dies as "timeout-or-duplicate".

const SITE_KEY = process.env.NEXT_PUBLIC_TURNSTILE_SITE_KEY

/** True when the widget will actually render (parent forms can gate on it). */
export const TURNSTILE_ENABLED = !!SITE_KEY

const SCRIPT_SRC = 'https://challenges.cloudflare.com/turnstile/v0/api.js?render=explicit'

interface TurnstileAPI {
  render: (
    el: HTMLElement,
    opts: {
      sitekey: string
      callback: (token: string) => void
      'expired-callback'?: () => void
      'error-callback'?: () => void
      theme?: 'auto' | 'light' | 'dark'
    },
  ) => string
  reset: (id: string) => void
  remove: (id: string) => void
}

export interface TurnstileHandle {
  /** Discard the (used or stale) token and run a fresh challenge. */
  reset: () => void
}

declare global {
  interface Window {
    turnstile?: TurnstileAPI
  }
}

let scriptPromise: Promise<void> | null = null
function loadScript(): Promise<void> {
  if (typeof window === 'undefined') return Promise.resolve()
  if (window.turnstile) return Promise.resolve()
  if (scriptPromise) return scriptPromise
  scriptPromise = new Promise<void>((resolve, reject) => {
    const s = document.createElement('script')
    s.src = SCRIPT_SRC
    s.async = true
    s.defer = true
    s.onload = () => resolve()
    s.onerror = () => reject(new Error('turnstile script failed to load'))
    document.head.appendChild(s)
  })
  return scriptPromise
}

const Turnstile = forwardRef<TurnstileHandle, { onVerify: (token: string) => void }>(
  function Turnstile({ onVerify }, ref) {
    const divRef = useRef<HTMLDivElement>(null)
    const widgetId = useRef<string | null>(null)

    useImperativeHandle(ref, () => ({
      reset() {
        // Clear the parent's token FIRST: even if the widget API isn't up,
        // a submit must not reuse the consumed token.
        onVerify('')
        if (widgetId.current && window.turnstile) {
          try { window.turnstile.reset(widgetId.current) } catch { /* noop */ }
        }
      },
    }))

    useEffect(() => {
      if (!SITE_KEY) return
      let cancelled = false
      loadScript()
        .then(() => {
          if (cancelled || !divRef.current || !window.turnstile) return
          widgetId.current = window.turnstile.render(divRef.current, {
            sitekey: SITE_KEY,
            callback: (token) => onVerify(token),
            'expired-callback': () => onVerify(''),
            'error-callback': () => onVerify(''),
            theme: 'light',
          })
        })
        .catch(() => onVerify(''))
      return () => {
        cancelled = true
        if (widgetId.current && window.turnstile) {
          try { window.turnstile.remove(widgetId.current) } catch { /* noop */ }
        }
      }
      // onVerify is a stable setState updater from the parent; render once.
      // eslint-disable-next-line react-hooks/exhaustive-deps
    }, [])

    if (!SITE_KEY) return null
    return <div ref={divRef} style={{ marginTop: 4 }} />
  },
)

export default Turnstile
