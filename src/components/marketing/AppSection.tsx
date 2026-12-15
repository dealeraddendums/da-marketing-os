const APP_STORE_URL = 'https://apps.apple.com/us/app/dealeraddendums-5-0/id6788451484'
// Google Play install-referrer tracking (shows as utm_source=dealeraddendums.com
// in Play Console acquisition reports). The referrer value is URL-encoded as
// Play requires: utm_source=dealeraddendums.com&utm_medium=homepage&utm_campaign=da_mobile
const PLAY_STORE_URL =
  'https://play.google.com/store/apps/details?id=com.dealeraddendums.damobile' +
  '&referrer=utm_source%3Ddealeraddendums.com%26utm_medium%3Dhomepage%26utm_campaign%3Dda_mobile'

/**
 * "DA Mobile" — homepage section for the companion app, live on BOTH stores
 * (iOS 2026-07, Android 2026-12). Badges are the stores' official, unmodified
 * assets: Apple's marketing badge SVG and Google's "Get it on Google Play"
 * badge PNG, which ships with its required clear space baked into the image
 * (do not crop or restyle it — Google's brand guidelines). Screenshots are the
 * app's own Play-listing screenshots. No ratings or download-count claims.
 */
export default function AppSection() {
  return (
    <section
      id="da-mobile"
      style={{
        background: '#f7f9fb',
        padding: '64px 24px',
        fontFamily: "'Roboto', sans-serif",
      }}
    >
      <div
        style={{
          maxWidth: 1100,
          margin: '0 auto',
          display: 'flex',
          alignItems: 'center',
          justifyContent: 'space-between',
          gap: 32,
          flexWrap: 'wrap',
        }}
      >
        <div style={{ flex: '1 1 420px' }}>
          <p style={{ fontSize: 13, fontWeight: 700, color: '#1976d2', textTransform: 'uppercase', letterSpacing: '.06em', margin: '0 0 8px' }}>
            DA Mobile — now on iPhone and Android
          </p>
          <h2 style={{ fontSize: 28, fontWeight: 700, color: '#2a2b3c', margin: '0 0 12px' }}>
            Print addendums from the lot
          </h2>
          <p style={{ fontSize: 16, color: '#55595c', lineHeight: 1.6, margin: '0 0 20px', maxWidth: 520 }}>
            Scan a VIN with your phone&apos;s camera, barcode or QR code and print addendums
            right from the lot. DA Mobile is a companion to your DealerAddendums account,
            so you&apos;ll need an active subscription to sign in.
          </p>
          <div style={{ display: 'flex', alignItems: 'center', flexWrap: 'wrap', gap: 4 }}>
            <a href={APP_STORE_URL} target="_blank" rel="noopener noreferrer" aria-label="Download on the App Store">
              {/* eslint-disable-next-line @next/next/no-img-element */}
              <img src="/images/app-store-badge.svg" alt="Download on the App Store" style={{ height: 52, display: 'block' }} />
            </a>
            {/* Google's badge PNG carries its mandatory clear space inside the
                asset, so it renders taller than the Apple badge for the same
                visible badge height. */}
            <a href={PLAY_STORE_URL} target="_blank" rel="noopener noreferrer" aria-label="Get it on Google Play">
              {/* eslint-disable-next-line @next/next/no-img-element */}
              <img src="/images/google-play-badge.png" alt="Get it on Google Play" style={{ height: 78, display: 'block' }} />
            </a>
          </div>
        </div>
        <div style={{ flex: '0 0 auto', display: 'flex', gap: 16 }}>
          {/* eslint-disable-next-line @next/next/no-img-element */}
          <img
            src="/images/da-mobile/scan-vin.webp"
            alt="DA Mobile scanning a VIN barcode on a phone"
            width={166}
            height={360}
            loading="lazy"
            style={{ display: 'block', border: '1px solid #e0e0e0', borderRadius: 12, background: '#fff', width: 166, height: 360, objectFit: 'cover', objectPosition: 'top' }}
          />
          {/* eslint-disable-next-line @next/next/no-img-element */}
          <img
            src="/images/da-mobile/print-addendum.webp"
            alt="DA Mobile vehicle screen with dealer-installed options and Print Now"
            width={166}
            height={360}
            loading="lazy"
            style={{ display: 'block', border: '1px solid #e0e0e0', borderRadius: 12, background: '#fff', width: 166, height: 360, objectFit: 'cover', objectPosition: 'top' }}
          />
        </div>
      </div>
    </section>
  )
}
