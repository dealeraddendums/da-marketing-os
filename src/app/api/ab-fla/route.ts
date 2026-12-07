import { NextResponse } from 'next/server'
import { supabase } from '@/lib/supabase'
import { isAdminAuthed } from '@/lib/reputation'
import { abFlaBPct } from '@/lib/ab-home'

export const dynamic = 'force-dynamic'

// "Home Features/Logos/Android" layout test — first-party numbers for the
// admin A/B tab card. Mirrors /api/ab-home (the Home B test's card):
// visitors/assigned/form starts from ab_home_stats (experiment='home_fla',
// migration 031), submits/signups from marketing_leads.ab_home_fla, dates and
// notes from the channel_experiments registry row 'home_fla_layout'.

interface BucketStats {
  visitors: number     // beacon-verified (JS ran; once per browser per 24h)
  assignedRaw: number  // every middleware assignment, UA-passing bots included
  formStarts: number
  submits: number
  signups: number // confirmed (provisioned) trials — the success metric
}

export async function GET() {
  if (!isAdminAuthed()) {
    return NextResponse.json({ error: 'Unauthorized' }, { status: 401 })
  }
  const empty = (): BucketStats => ({ visitors: 0, assignedRaw: 0, formStarts: 0, submits: 0, signups: 0 })
  const buckets: Record<'A' | 'B', BucketStats> = { A: empty(), B: empty() }
  let live = false
  let startDate: string | null = null
  let endDate: string | null = null
  let decision: string | null = null
  let notes: string | null = null

  try {
    const { data: exp } = await supabase
      .from('channel_experiments')
      .select('start_date, end_date, decision, notes')
      .eq('name', 'home_fla_layout')
      .maybeSingle()
    const row = exp as { start_date?: string; end_date?: string | null; decision?: string; notes?: string | null } | null
    startDate = row?.start_date ?? null
    endDate = row?.end_date ?? null
    decision = row?.decision ?? null
    notes = row?.notes ?? null
    const { data: stats, error: statsErr } = await supabase
      .from('ab_home_stats')
      .select('bucket, metric, count')
      .eq('experiment', 'home_fla')
    if (!statsErr && stats) {
      live = true
      for (const row of stats as Array<{ bucket: 'A' | 'B'; metric: string; count: number }>) {
        const b = buckets[row.bucket]
        if (!b) continue
        if (row.metric === 'visitors') b.visitors = row.count
        if (row.metric === 'assigned_raw') b.assignedRaw = row.count
        if (row.metric === 'form_start') b.formStarts = row.count
      }
    }

    for (const bucket of ['A', 'B'] as const) {
      const { count: submits } = await supabase
        .from('marketing_leads')
        .select('id', { count: 'exact', head: true })
        .eq('ab_home_fla', bucket)
      const { count: signups } = await supabase
        .from('marketing_leads')
        .select('id', { count: 'exact', head: true })
        .eq('ab_home_fla', bucket)
        .not('confirmed_at', 'is', null)
      buckets[bucket].submits = submits || 0
      buckets[bucket].signups = signups || 0
      if (submits) live = true
    }
  } catch (e) {
    console.error('ab-fla stats error:', e)
  }

  return NextResponse.json({ live, pct: abFlaBPct(), startDate, endDate, decision, notes, buckets })
}
