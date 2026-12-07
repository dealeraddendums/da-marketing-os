-- 031_ab_home_fla.sql — "Home Features/Logos/Android" homepage layout A/B test.
-- Apply to the da-marketing-os Supabase project (huqohncglbshwuzeguvb).
--
-- Second test on the Home B mechanism (migration 027). A = the current
-- homepage, untouched. B = an exact copy of A plus three changes (features
-- grid reworked, dealer-group logos, Android "coming soon"). Bucketing is
-- server-side in middleware.ts (cookie da_ab_fla, env AB_FLA_B_PCT, default
-- 0 = all-A = draft). The Home B test's slot (da_ab_home / AB_HOME_B_PCT /
-- marketing_leads.ab_home) is NOT reused: its final numbers stay frozen and
-- its /?variant=B preview keeps working.
--
-- Three pieces, mirroring 027:
--   1. marketing_leads.ab_home_fla — the bucket, stamped at form submission,
--      so confirmed (provisioned) trials can be counted per variant.
--   2. ab_home_stats generalized by experiment — the Home B rows become
--      experiment='home_b' (the default), the new test counts under
--      experiment='home_fla'. increment_ab_home_stat grows a p_experiment
--      parameter (default 'home_b', so existing callers are unchanged); the
--      old two-argument function is dropped so PostgREST RPC resolution
--      stays unambiguous.
--   3. A channel_experiments registry row. As with 027, there is no draft
--      status — "draft" is expressed in notes and by AB_FLA_B_PCT=0.

-- 1 ── the bucket on the lead ------------------------------------------------
alter table marketing_leads
  add column if not exists ab_home_fla text
  check (ab_home_fla is null or ab_home_fla in ('A', 'B'));

-- 2 ── per-experiment counters ------------------------------------------------
alter table ab_home_stats
  add column if not exists experiment text not null default 'home_b';

alter table ab_home_stats drop constraint ab_home_stats_pkey;

alter table ab_home_stats add primary key (experiment, bucket, metric);

drop function if exists increment_ab_home_stat(text, text);

create or replace function increment_ab_home_stat(
  p_bucket text,
  p_metric text,
  p_experiment text default 'home_b'
)
returns void
language sql
as $$
  insert into ab_home_stats (experiment, bucket, metric, count)
  values (p_experiment, p_bucket, p_metric, 1)
  on conflict (experiment, bucket, metric) do update
    set count = ab_home_stats.count + 1, updated_at = now();
$$;

-- Same lockdown as 027: the anon key ships in public JS; service role only.
revoke all on function increment_ab_home_stat(text, text, text) from public;

revoke all on function increment_ab_home_stat(text, text, text) from anon;

revoke all on function increment_ab_home_stat(text, text, text) from authenticated;

grant execute on function increment_ab_home_stat(text, text, text) to service_role;

-- 3 ── experiment registry row ------------------------------------------------
insert into channel_experiments
  (name, channel, utm_source, start_date, threshold, notes)
select
  'home_fla_layout', 'Homepage layout test', 'home_fla_layout',
  current_date, 1,
  'Home Features/Logos/Android. DRAFT until AB_FLA_B_PCT > 0 (set in .env.production on the marketing box; 0 = all traffic sees A). '
  || 'Variants: A = current homepage (control, untouched), B = exact copy of A with three changes — features grid '
  || '(3 cards removed, reordered, Android card added), dealer-group logos instead of text names, Android app coming-soon block. '
  || 'Success metric: provisioned (confirmed) trials, via marketing_leads.ab_home_fla. '
  || 'NOT a channel test — utm_source here is a sentinel that matches no leads; measurement runs on '
  || 'marketing_leads.ab_home_fla + ab_home_stats experiment=home_fla (see the card on the admin A/B tab). '
  || 'Preview: /?variant2=B. start_date is the registration date; correct it when the test actually starts.'
where not exists (
  select 1 from channel_experiments where lower(name) = 'home_fla_layout'
);
