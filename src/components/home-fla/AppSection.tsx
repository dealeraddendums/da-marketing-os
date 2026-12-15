// Variant B of the "Home Features/Logos/Android" test originally carried its
// own copy of the control's iPhone section plus a disabled Android
// "coming soon" block. DA Mobile went LIVE on Google Play in December 2026
// and the control now renders the unified iPhone+Android "DA Mobile" section,
// so the variant re-exports the control component — the old coming-soon block
// would be false. (Allan, 2026-12-15. NB this removes the test's "Android"
// dimension: if FLA round 2 ever starts, it now tests features grid + logos
// only — revisit the registered draft before starting.)
export { default } from '@/components/marketing/AppSection'
