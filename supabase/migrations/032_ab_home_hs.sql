-- 032_ab_home_hs.sql — "Home HS" homepage layout A/B test.
-- Apply to the da-marketing-os Supabase project (huqohncglbshwuzeguvb).
--
-- Third test on the Home B mechanism (027, generalized by experiment in 031).
-- A = the current homepage, untouched. B = a faithful rebuild of the pre-2026
-- (HubSpot-era) homepage (src/components/home-hs/), converting through the
-- same CTASection trial form as A. Bucketing is server-side in middleware.ts
-- (cookie da_ab_hs, env AB_HS_B_PCT, default 0 = all-A = draft; preview
-- /?variant3=B). The Home B and FLA slots are untouched.
--
-- Only two pieces are needed: ab_home_stats is already keyed by experiment
-- (031), so the counters need no DDL.

-- 1 ── the bucket on the lead ------------------------------------------------
alter table marketing_leads
  add column if not exists ab_home_hs text
  check (ab_home_hs is null or ab_home_hs in ('A', 'B'));

-- 2 ── experiment registry row ------------------------------------------------
insert into channel_experiments
  (name, channel, utm_source, start_date, threshold, notes)
select
  'home_hs_layout', 'Homepage layout test', 'home_hs_layout',
  current_date, 1,
  'Home HS — old (HubSpot-era) homepage rebuilt as variant B. DRAFT until AB_HS_B_PCT > 0 '
  || '(set in .env.production on the marketing box; 0 = all traffic sees A). '
  || 'Variants: A = current homepage (control, untouched), B = faithful rebuild of the pre-2026 one-page site '
  || '(hero, overview tabs, features, numbers, examples, testimonials, groups, team, contact, pricing) with the '
  || 'CURRENT CTASection trial form (Turnstile) instead of the old form. '
  || 'Success metric: verified (confirmed) trials, via marketing_leads.ab_home_hs. '
  || 'NOT a channel test — utm_source here is a sentinel that matches no leads; measurement runs on '
  || 'marketing_leads.ab_home_hs + ab_home_stats experiment=home_hs (see the card on the admin A/B tab). '
  || 'Do not run at a knob > 0 while AB_FLA_B_PCT > 0 — middleware gives FLA priority and the tests would '
  || 'dilute each other''s eligible traffic. Preview: /?variant3=B. '
  || 'start_date is the registration date; correct it when the test actually starts.'
where not exists (
  select 1 from channel_experiments where lower(name) = 'home_hs_layout'
);
