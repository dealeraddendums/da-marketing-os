import { useState, useEffect, useRef } from "react";
import HeroSlidesAdmin from "@/components/admin/HeroSlidesAdmin";
import AiVisibilityPanel from "@/components/admin/AiVisibilityPanel";

// ── DA Design System — exact values from DADesignGuidelines.md ────────────────
const C = {
  // Core
  navy:          "#2a2b3c",   // topbar, sidebar background
  orange:        "#ffa500",   // nav accent, active states
  blue:          "#1976d2",   // primary action buttons
  blueLight:     "#2196f3",   // secondary blue, hover, info badges
  // Feedback
  success:       "#4caf50",
  error:         "#ff5252",
  warning:       "#ff9800",
  // Backgrounds
  bgApp:         "#3a6897",   // main page background
  bgSurface:     "#ffffff",   // cards, panels, modals
  bgSubtle:      "#f5f6f7",   // alternating rows, input backgrounds
  // Text
  textPrimary:   "#333333",
  textSecondary: "#55595c",
  textMuted:     "#78828c",
  textInverse:   "#ffffff",
  // Borders
  border:        "#e0e0e0",
  borderStrong:  "#c0c0c0",
};

// ── Badge color maps per DA spec ──────────────────────────────────────────────
const BADGE = {
  success: { bg: "#e8f5e9", text: "#2e7d32" },
  error:   { bg: "#ffebee", text: "#c62828" },
  info:    { bg: "#e3f2fd", text: "#1565c0" },
  warning: { bg: "#fff3e0", text: "#e65100" },
  neutral: { bg: "#f5f6f7", text: "#55595c" },
};

// ── Mock data ─────────────────────────────────────────────────────────────────
// ── UI Primitives ─────────────────────────────────────────────────────────────

const Badge = ({ children, variant = "neutral" }) => {
  const { bg, text } = BADGE[variant] || BADGE.neutral;
  return (
    <span style={{
      display: "inline-block",
      borderRadius: 20,
      fontSize: 11,
      fontWeight: 700,
      padding: "2px 8px",
      background: bg,
      color: text,
    }}>{children}</span>
  );
};

const statusVariant = (status) => ({
  running:   "success",
  published: "success",
  scheduled: "info",
  draft:     "warning",
  paused:    "neutral",
}[status] || "neutral");

const statusLabel = (status) => ({
  running:   "Running",
  published: "Published",
  scheduled: "Scheduled",
  draft:     "Draft",
  paused:    "Paused",
}[status] || status);

// Card: white bg, 1px #e0e0e0 border, 6px radius, NO box-shadow
const Card = ({ children, style = {} }) => (
  <div style={{
    background: C.bgSurface,
    border: `1px solid ${C.border}`,
    borderRadius: 6,
    padding: 24,
    ...style,
  }}>{children}</div>
);

// Section header: 16px weight 600, border-bottom, padding-bottom 12
const SectionTitle = ({ children, action }) => (
  <div style={{
    display: "flex", justifyContent: "space-between", alignItems: "center", gap: 12,
    borderBottom: `1px solid ${C.border}`, paddingBottom: 12, marginBottom: 16,
  }}>
    <h2 style={{
      margin: 0, fontSize: 16, fontWeight: 600, color: C.textPrimary,
      minWidth: 0, overflow: "hidden", textOverflow: "ellipsis", whiteSpace: "nowrap",
    }}>{children}</h2>
    {action && <div style={{ flexShrink: 0 }}>{action}</div>}
  </div>
);

// Progress bar — flat, no rounded pill ends
const MiniBar = ({ pct, color = C.blue, height = 6 }) => (
  <div style={{ background: C.bgSubtle, borderRadius: 3, height, overflow: "hidden" }}>
    <div style={{
      width: `${Math.min(pct, 100)}%`, height: "100%",
      background: color, borderRadius: 3,
      transition: "width 0.4s ease",
    }} />
  </div>
);

const PlatformIcon = ({ platform }) => {
  const map = {
    linkedin: { label: "in", color: "#0077b5" },
    twitter:  { label: "𝕏",  color: "#1da1f2" },
    facebook: { label: "f",  color: "#1877f2" },
  };
  // LinkedIn-only since 2026-11-12: a missing/unknown channel IS LinkedIn
  // (twitter/facebook stay mapped so rejected legacy rows keep their icon).
  const { label, color } = map[(platform || "").toLowerCase()] || map.linkedin;
  return (
    <span style={{
      display: "inline-flex", alignItems: "center", justifyContent: "center",
      width: 24, height: 24, borderRadius: 4,
      fontSize: 11, fontWeight: 700,
      background: C.bgSubtle,
      color: color,
      border: `1px solid ${C.border}`,
      flexShrink: 0,
    }}>{label}</span>
  );
};

// Small action button (height 28px per table row spec)
const SmallButton = ({ children, onClick, variant = "secondary", disabled = false, title, style = {} }) => {
  const styles = {
    primary:   { bg: C.blue,    color: "#fff", border: C.blue    },
    secondary: { bg: C.bgSurface, color: C.textPrimary, border: C.border },
    success:   { bg: C.success, color: "#fff", border: C.success },
    danger:    { bg: C.error,   color: "#fff", border: C.error   },
  };
  const s = styles[variant] || styles.secondary;
  return (
    <button onClick={onClick} disabled={disabled} title={title} style={{
      height: 28, padding: "0 10px", fontSize: 12,
      background: disabled ? C.bgSubtle : s.bg,
      color: disabled ? C.textMuted : s.color,
      border: `1px solid ${disabled ? C.border : s.border}`,
      borderRadius: 4, cursor: disabled ? "not-allowed" : "pointer",
      opacity: disabled ? 0.5 : 1,
      fontFamily: "Roboto, sans-serif",
      ...style,
    }}>{children}</button>
  );
};

// Spinning loader (uses the da-spin keyframe in globals.css).
const Spinner = ({ size = 12 }) => (
  <svg width={size} height={size} viewBox="0 0 24 24" aria-hidden="true"
    style={{ animation: "da-spin 0.7s linear infinite", flexShrink: 0 }}>
    <circle cx="12" cy="12" r="9" fill="none" stroke="currentColor" strokeWidth="3" strokeOpacity="0.25" />
    <path d="M12 3a9 9 0 0 1 9 9" fill="none" stroke="currentColor" strokeWidth="3" strokeLinecap="round" />
  </svg>
);

// Sparkle/wand icon for the Humanize (AI) action.
const WandIcon = ({ size = 13 }) => (
  <svg width={size} height={size} viewBox="0 0 24 24" fill="currentColor" aria-hidden="true" style={{ flexShrink: 0 }}>
    <path d="M11.5 2l1.5 4.1L17 7.6l-4 1.5L11.5 13l-1.5-3.9L6 7.6l4-1.5L11.5 2z" />
    <path d="M18 13.5l.9 2.1 2.1.9-2.1.9-.9 2.1-.9-2.1-2.1-.9 2.1-.9.9-2.1z" opacity="0.7" />
  </svg>
);

// Internal "[ALLAN: …]" editor notes — must be resolved before publishing.
const findPlaceholders = (s) => (s || "").match(/\[ALLAN:[^\]]*\]/g) || [];

// Standard button (height 36px)
const Button = ({ children, onClick, variant = "primary", disabled = false, loading = false }) => {
  const styles = {
    primary:   { bg: C.blue,    color: "#fff",         border: C.blue    },
    success:   { bg: C.success, color: "#fff",         border: C.success },
    danger:    { bg: C.error,   color: "#fff",         border: C.error   },
    secondary: { bg: C.bgSurface, color: C.textPrimary, border: C.border },
  };
  const s = styles[variant] || styles.primary;
  return (
    <button onClick={onClick} disabled={disabled || loading} style={{
      height: 36, padding: "0 16px", fontSize: 14,
      background: (disabled || loading) ? C.bgSubtle : s.bg,
      color: (disabled || loading) ? C.textMuted : s.color,
      border: `1px solid ${(disabled || loading) ? C.border : s.border}`,
      borderRadius: 4, cursor: (disabled || loading) ? "not-allowed" : "pointer",
      opacity: (disabled || loading) ? 0.5 : 1,
      fontFamily: "Roboto, sans-serif", fontWeight: 500,
    }}>{loading ? "Loading…" : children}</button>
  );
};

// ── Input / Select styled per DA spec ─────────────────────────────────────────
const inputStyle = {
  height: 36, border: `1px solid ${C.border}`, borderRadius: 4,
  padding: "0 12px", fontSize: 14, fontFamily: "Roboto, sans-serif",
  color: C.textPrimary, background: C.bgSurface, width: "100%", boxSizing: "border-box",
};

// ── AI Copy Generator ─────────────────────────────────────────────────────────
function CopyGenerator() {
  const [section,  setSection]  = useState("hero");
  const [audience, setAudience] = useState("franchise dealers");
  const [goal,     setGoal]     = useState("increase free trial signups");
  const [loading,  setLoading]  = useState(false);
  const [variants, setVariants] = useState(null);
  const [error,    setError]    = useState(null);

  const generate = async () => {
    setLoading(true); setVariants(null); setError(null);
    try {
      const res = await fetch("/api/ai-copy", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ section, audience, goal }),
      });
      const data = await res.json().catch(() => ({}));
      if (!res.ok) throw new Error(data.error || `HTTP ${res.status}`);
      if (data.error) throw new Error(data.error);
      setVariants(data.variants);
    } catch (e) {
      setError(`Generation failed — ${e.message || "check API connection."}`);
    }
    setLoading(false);
  };

  return (
    <Card>
      <SectionTitle>AI Copy Generator</SectionTitle>

      {/* Form row */}
      <div style={{ display: "grid", gridTemplateColumns: "1fr 1fr 1fr", gap: 16, marginBottom: 16 }}>
        {[
          ["Section", section, setSection,
            ["hero","features","pricing","cta","testimonials"]],
          ["Audience", audience, setAudience,
            ["franchise dealers","used car dealers","single-point dealer","Kia dealers","Ford dealers"]],
          ["Goal", goal, setGoal,
            ["increase free trial signups","improve trust","reduce bounce","emphasize compliance"]],
        ].map(([label, val, setter, opts]) => (
          <div key={label}>
            <label style={{ display: "block", fontSize: 14, fontWeight: 500, color: C.textSecondary, marginBottom: 6 }}>
              {label}
            </label>
            <select value={val} onChange={e => setter(e.target.value)} style={{ ...inputStyle }}>
              {opts.map(o => <option key={o} value={o}>{o}</option>)}
            </select>
          </div>
        ))}
      </div>

      <Button onClick={generate} loading={loading} variant="primary">Generate Variants</Button>

      {error && (
        <div style={{ marginTop: 12, fontSize: 12, color: C.error }}>{error}</div>
      )}

      {variants && (
        <div style={{ display: "grid", gridTemplateColumns: "1fr 1fr 1fr", gap: 16, marginTop: 20 }}>
          {variants.map((v, i) => (
            <div key={i} style={{
              background: C.bgSubtle, border: `1px solid ${C.border}`,
              borderRadius: 6, padding: 16,
            }}>
              <div style={{ display: "flex", justifyContent: "space-between", alignItems: "center", marginBottom: 10 }}>
                <Badge variant="info">{v.variant}</Badge>
                <SmallButton variant="primary">Use this</SmallButton>
              </div>
              <div style={{ fontSize: 16, fontWeight: 600, color: C.textPrimary, lineHeight: 1.3, marginBottom: 6 }}>
                {v.headline}
              </div>
              <div style={{ fontSize: 14, color: C.textSecondary, lineHeight: 1.5, marginBottom: 8 }}>
                {v.subheadline}
              </div>
              <div style={{
                fontSize: 12, color: C.textMuted, fontStyle: "italic",
                borderTop: `1px solid ${C.border}`, paddingTop: 8,
              }}>
                {v.reasoning}
              </div>
            </div>
          ))}
        </div>
      )}
    </Card>
  );
}

// ── Blog Generator ────────────────────────────────────────────────────────────
// Generation runs as a background job (POST → 202 {jobId} → poll GET ?id=),
// the same pattern as the AI Visibility runner: the old synchronous request
// held the connection open for the whole model call (30–150s), which read as
// "the generator hangs" and lost everything on a tab switch. Progress now
// survives tab switches via sessionStorage (job id + results).
const BLOGGEN_KEY = "da_bloggen_state";

function readBloggenState() {
  try { return JSON.parse(sessionStorage.getItem(BLOGGEN_KEY) || "{}") || {}; } catch { return {}; }
}
function writeBloggenState(patch) {
  try { sessionStorage.setItem(BLOGGEN_KEY, JSON.stringify({ ...readBloggenState(), ...patch })); } catch {}
}

async function pollBlogJob(jobId) {
  // ~8 min ceiling; the server job itself times out well before that.
  for (let i = 0; i < 120; i++) {
    await new Promise(r => setTimeout(r, 4000));
    const res = await fetch(`/api/blog-generate?id=${encodeURIComponent(jobId)}`);
    const data = await res.json().catch(() => ({}));
    if (!res.ok) throw new Error(data.error || `HTTP ${res.status}`);
    if (data.status === "done") return data.result;
    if (data.status === "error") throw new Error(data.error || "Generation failed");
  }
  throw new Error("Timed out waiting for the generation job");
}

function BlogGenerator() {
  const [topic,          setTopic]          = useState("");
  const [loading,        setLoading]        = useState(false);
  const [generatingFull, setGeneratingFull] = useState(false);
  const [saving,         setSaving]         = useState(false);
  const [result,         setResult]         = useState(null);
  const [fullMdx,        setFullMdx]        = useState(null);
  const [saveMsg,        setSaveMsg]        = useState(null);
  const [error,          setError]          = useState(null);
  const aliveRef = useRef(true);

  const finishJob = (kind, res) => {
    if (kind === "full") { setFullMdx(res); setGeneratingFull(false); writeBloggenState({ fullMdx: res, job: null }); }
    else { setResult(res); setLoading(false); writeBloggenState({ result: res, fullMdx: null, job: null }); }
  };
  const failJob = (kind, e) => {
    setError(kind === "full"
      ? `Full post generation failed — ${e.message}`
      : `Generation failed — ${e.message || "check API connection."}`);
    setLoading(false); setGeneratingFull(false);
    writeBloggenState({ job: null });
  };

  const startJob = async (kind, body) => {
    const res = await fetch("/api/blog-generate", {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify(body),
    });
    const data = await res.json().catch(() => ({}));
    if (!res.ok || data.error) throw new Error(data.error || `HTTP ${res.status}`);
    writeBloggenState({ job: { jobId: data.jobId, kind }, topic: body.topic });
    const result = await pollBlogJob(data.jobId);
    return result;
  };

  // Resume after a tab switch: restore outline/full results, and re-attach to
  // a generation that is still running server-side.
  useEffect(() => {
    aliveRef.current = true;
    const saved = readBloggenState();
    if (saved.topic) setTopic(t => t || saved.topic);
    if (saved.result) setResult(saved.result);
    if (saved.fullMdx) setFullMdx(saved.fullMdx);
    if (saved.job?.jobId) {
      const kind = saved.job.kind;
      if (kind === "full") setGeneratingFull(true); else setLoading(true);
      pollBlogJob(saved.job.jobId)
        .then(res => { if (aliveRef.current) finishJob(kind, res); else writeBloggenState({ [kind === "full" ? "fullMdx" : "result"]: res, job: null }); })
        .catch(e => { if (aliveRef.current) failJob(kind, e); else writeBloggenState({ job: null }); });
    }
    return () => { aliveRef.current = false; };
  }, []);

  const generate = async () => {
    if (!topic.trim()) return;
    setLoading(true); setResult(null); setFullMdx(null); setSaveMsg(null); setError(null);
    writeBloggenState({ result: null, fullMdx: null });
    try {
      const data = await startJob("outline", { topic, mode: "outline" });
      if (aliveRef.current) finishJob("outline", data); else writeBloggenState({ result: data, job: null });
    } catch (e) {
      if (aliveRef.current) failJob("outline", e); else writeBloggenState({ job: null });
    }
  };

  const writeFull = async () => {
    if (!result) return;
    setGeneratingFull(true); setFullMdx(null); setSaveMsg(null); setError(null);
    try {
      const data = await startJob("full", {
        topic: result.title || topic, mode: "full", keywords: result.keywords || [],
      });
      if (aliveRef.current) finishJob("full", data); else writeBloggenState({ fullMdx: data, job: null });
    } catch (e) {
      if (aliveRef.current) failJob("full", e); else writeBloggenState({ job: null });
    }
  };

  const addToQueue = async () => {
    if (!fullMdx) return;
    setSaving(true); setSaveMsg(null);
    try {
      const res = await fetch("/api/blog-save", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ slug: fullMdx.slug, mdx: fullMdx.mdx }),
      });
      const data = await res.json();
      if (!res.ok || data.error) throw new Error(data.error || `HTTP ${res.status}`);
      setSaveMsg(`Saved → ${data.url}`);
    } catch (e) {
      setError(`Save failed — ${e.message}`);
    }
    setSaving(false);
  };

  // Social generation moved to the Blog Queue (published posts only — a draft's
  // URL is a noindex preview, so promoting one was never right).

  return (
    <Card>
      <SectionTitle>AI Blog Generator</SectionTitle>

      <div style={{ display: "flex", gap: 12, marginBottom: 16 }}>
        <input
          value={topic}
          onChange={e => setTopic(e.target.value)}
          onKeyDown={e => e.key === "Enter" && generate()}
          placeholder="e.g. How car dealers can reduce compliance risk in 2026"
          style={{ ...inputStyle, flex: 1 }}
        />
        <Button onClick={generate} loading={loading} disabled={!topic.trim()}>
          Generate Outline
        </Button>
      </div>

      {error && <div style={{ fontSize: 12, color: C.error, marginBottom: 8 }}>{error}</div>}
      {saveMsg && <div style={{ fontSize: 12, color: C.success, marginBottom: 8 }}>✓ {saveMsg}</div>}

      {result && (
        <div>
          {/* Outline preview */}
          <div style={{
            background: C.bgSubtle, border: `1px solid ${C.border}`,
            borderRadius: 6, padding: 16, marginBottom: 12,
          }}>
            <div style={{ fontSize: 16, fontWeight: 600, color: C.textPrimary, marginBottom: 4 }}>
              {result.title}
            </div>
            <div style={{ fontSize: 13, color: C.textSecondary, marginBottom: 10 }}>
              {result.metaDescription}
            </div>
            <div style={{ display: "flex", gap: 8, flexWrap: "wrap", marginBottom: 12 }}>
              <Badge variant="info">{result.estimatedReadTime}</Badge>
              {(result.keywords || []).map(k => <Badge key={k} variant="neutral">{k}</Badge>)}
            </div>
            <div style={{ borderTop: `1px solid ${C.border}`, paddingTop: 12 }}>
              {(result.outline || []).map((s, i) => (
                <div key={i} style={{ marginBottom: 10 }}>
                  <div style={{ fontSize: 13, fontWeight: 600, color: C.blue, marginBottom: 2 }}>
                    {i + 1}. {s.heading}
                  </div>
                  <div style={{ fontSize: 13, color: C.textSecondary }}>{s.summary}</div>
                </div>
              ))}
            </div>
            <div style={{
              borderTop: `1px solid ${C.border}`, paddingTop: 10,
              fontSize: 13, color: C.success, fontStyle: "italic",
            }}>
              {result.cta}
            </div>
          </div>

          {/* Action buttons */}
          <div style={{ display: "flex", gap: 8, marginBottom: fullMdx ? 16 : 0 }}>
            <SmallButton variant="primary" onClick={writeFull} disabled={generatingFull}>
              {generatingFull ? "Writing…" : "Write Full Post"}
            </SmallButton>
            <SmallButton
              variant="secondary"
              onClick={addToQueue}
              disabled={!fullMdx || saving}
            >
              {saving ? "Saving…" : "Add to Queue"}
            </SmallButton>
          </div>

          {/* Full MDX preview */}
          {fullMdx && (
            <div>
              <div style={{
                fontSize: 12, fontWeight: 700, color: C.textMuted,
                textTransform: "uppercase", letterSpacing: "0.08em",
                marginBottom: 6,
              }}>
                Full Post Preview — {fullMdx.slug}.mdx
              </div>
              <textarea
                readOnly
                value={fullMdx.mdx}
                rows={18}
                style={{
                  ...inputStyle,
                  height: "auto",
                  width: "100%",
                  fontFamily: "monospace",
                  fontSize: 12,
                  lineHeight: 1.6,
                  padding: "12px",
                  resize: "vertical",
                  boxSizing: "border-box",
                  color: C.textPrimary,
                  background: "#fafafa",
                }}
              />
            </div>
          )}
        </div>
      )}
    </Card>
  );
}

// ── New Experiment Modal ──────────────────────────────────────────────────────
function NewExperimentModal({ onClose }) {
  const [name, setName] = useState("");
  const [hypothesis, setHypothesis] = useState("");
  const [saving, setSaving] = useState(false);

  const save = async () => {
    if (!name.trim()) return;
    setSaving(true);
    // Record experiment start as a synthetic event in ab_events so the
    // ab-data route can anchor "started" dates. Full experiment CRUD is Phase 3.
    await fetch("/api/ab-track", {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({
        event: "experiment_start",
        abVariant: "new",
        utmTerm: `exp:${name.trim()}`,
        headline: hypothesis,
        aiGenerated: false,
      }),
    }).catch(() => {});
    setSaving(false);
    onClose(name.trim());
  };

  return (
    <div style={{
      position: "fixed", inset: 0, background: "rgba(0,0,0,0.5)",
      zIndex: 1000, display: "flex", alignItems: "center", justifyContent: "center",
    }}>
      <div style={{
        background: C.bgSurface, borderRadius: 6,
        boxShadow: "0 8px 32px rgba(0,0,0,0.18)",
        width: 480, padding: 28,
      }}>
        <div style={{ display: "flex", justifyContent: "space-between", alignItems: "center", marginBottom: 20, borderBottom: `1px solid ${C.border}`, paddingBottom: 12 }}>
          <h2 style={{ margin: 0, fontSize: 18, fontWeight: 600, color: C.textPrimary }}>New Experiment</h2>
          <button onClick={() => onClose(null)} style={{ background: "none", border: "none", fontSize: 18, cursor: "pointer", color: C.textMuted }}>×</button>
        </div>
        <div style={{ display: "grid", gap: 16 }}>
          <div>
            <label style={{ display: "block", fontSize: 14, fontWeight: 500, color: C.textSecondary, marginBottom: 6 }}>
              Experiment Name <span style={{ color: C.error }}>*</span>
            </label>
            <input
              value={name}
              onChange={e => setName(e.target.value)}
              placeholder="e.g. CTA button color — blue vs green"
              style={{ ...inputStyle }}
            />
          </div>
          <div>
            <label style={{ display: "block", fontSize: 14, fontWeight: 500, color: C.textSecondary, marginBottom: 6 }}>
              Hypothesis
            </label>
            <input
              value={hypothesis}
              onChange={e => setHypothesis(e.target.value)}
              placeholder="e.g. Green CTA will increase trial signups by 15%"
              style={{ ...inputStyle }}
            />
          </div>
          <div style={{ background: C.bgSubtle, borderRadius: 6, padding: "10px 14px", fontSize: 13, color: C.textMuted }}>
            Variants are tracked automatically via the <code>da_hero_ab</code> cookie (generic / personalized / dealertype). Custom variant tracking is available in Phase 3.
          </div>
        </div>
        <div style={{ display: "flex", justifyContent: "flex-end", gap: 10, marginTop: 24 }}>
          <Button variant="secondary" onClick={() => onClose(null)}>Cancel</Button>
          <Button variant="primary" onClick={save} loading={saving} disabled={!name.trim()}>
            Start Experiment
          </Button>
        </div>
      </div>
    </div>
  );
}

// ── Home B layout test (homepage "/" A/B) ─────────────────────────────────────
// First-party numbers only (ab_home_stats + marketing_leads.ab_home via
// /api/ab-home) — deliberately not GA4. Bucketing happens in middleware
// (cookie da_ab_home); the split is the AB_HOME_B_PCT env var on the box.
function HomeBCard() {
  const [data, setData] = useState(null);
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    fetch("/api/ab-home")
      .then(r => r.json())
      .then(d => { if (!d.error) setData(d); setLoading(false); })
      .catch(() => setLoading(false));
  }, []);

  const pct = data?.pct ?? 0;
  const buckets = data?.buckets || { A: {}, B: {} };
  const rows = [
    { label: "Visitors (beacon-verified)", key: "visitors" },
    { label: "Assigned (raw, incl. bots)", key: "assignedRaw" },
    { label: "Trial form starts", key: "formStarts" },
    { label: "Form submits", key: "submits" },
    { label: "Trial signups (confirmed)", key: "signups" },
  ];

  return (
    <Card style={{ marginBottom: 20 }}>
      <SectionTitle
        action={
          loading
            ? <Badge variant="neutral">Loading…</Badge>
            : data?.endDate
              ? <Badge variant="neutral">Ended {data.endDate}{data?.startDate ? ` (ran from ${data.startDate})` : ""} — 100% to A</Badge>
              : pct > 0
                ? <Badge variant="success">Running — {pct}/{100 - pct}{data?.startDate ? ` since ${data.startDate}` : ""}</Badge>
                : <Badge variant="neutral">Draft — AB_HOME_B_PCT=0, everyone sees A</Badge>
        }
      >Home B Layout Test</SectionTitle>
      <div style={{ fontSize: 12, color: C.textMuted, marginBottom: 12 }}>
        Homepage ("/") only. A = current homepage, B = Home B redesign. Preview with /?variant=B.
        Counts are first-party, not GA4. Visitors = the client-side beacon fired (real browser,
        once per 24h); Assigned (raw) = every middleware assignment — the gap between them is bots
        that pass the UA gate. Judge the test on Visitors.
      </div>
      {data?.endDate && (
        <div style={{
          fontSize: 12.5, color: C.textPrimary, marginBottom: 12, padding: "8px 10px",
          background: C.bgSubtle, border: `1px solid ${C.border}`, borderRadius: 6, whiteSpace: "pre-wrap",
        }}>
          {data?.notes?.includes("FINAL")
            ? data.notes.slice(data.notes.indexOf("FINAL"))
            : "Ended — the numbers below are the final results. Home B code and the /?variant=B preview are kept; raise AB_HOME_B_PCT to restart."}
        </div>
      )}
      {/* minmax(0,1fr): grid items default to min-width:auto, so without this
          wide content in either bucket could force the pair past the card and
          render as effectively stacked (one column per screen). */}
      <div style={{ display: "grid", gridTemplateColumns: "minmax(0,1fr) minmax(0,1fr)", gap: 10 }}>
        {["A", "B"].map(bucket => (
          <div key={bucket} style={{
            padding: 12, borderRadius: 6,
            background: C.bgSubtle, border: `1px solid ${C.border}`,
          }}>
            <div style={{ fontSize: 14, fontWeight: 600, color: C.textPrimary, marginBottom: 8 }}>
              {bucket === "A" ? "A — Current homepage (control)" : "B — Home B redesign"}
            </div>
            {rows.map(r => (
              <div key={r.key} style={{
                display: "flex", justifyContent: "space-between",
                fontSize: 13, color: C.textPrimary, padding: "3px 0",
              }}>
                <span style={{ color: C.textMuted }}>{r.label}</span>
                <span style={{ fontWeight: 600 }}>
                  {(buckets[bucket]?.[r.key] ?? 0).toLocaleString()}
                </span>
              </div>
            ))}
          </div>
        ))}
      </div>
    </Card>
  );
}

// ── "Home HS" layout test (homepage "/" A/B, test #3) ─────────────────────────
// Third slot on the same mechanism: cookie da_ab_hs, env knob AB_HS_B_PCT,
// stats under ab_home_stats experiment='home_hs', submits/signups from
// marketing_leads.ab_home_hs (via /api/ab-hs). B = faithful rebuild of the
// pre-2026 (HubSpot-era) homepage.
function HomeHsCard() {
  const [data, setData] = useState(null);
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    fetch("/api/ab-hs")
      .then(r => r.json())
      .then(d => { if (!d.error) setData(d); setLoading(false); })
      .catch(() => setLoading(false));
  }, []);

  const pct = data?.pct ?? 0;
  const buckets = data?.buckets || { A: {}, B: {} };
  const rows = [
    { label: "Visitors (beacon-verified)", key: "visitors" },
    { label: "Assigned (raw, incl. bots)", key: "assignedRaw" },
    { label: "Trial form starts", key: "formStarts" },
    { label: "Form submits", key: "submits" },
    { label: "Trial signups (confirmed)", key: "signups" },
  ];

  return (
    <Card style={{ marginBottom: 20 }}>
      <SectionTitle
        action={
          loading
            ? <Badge variant="neutral">Loading…</Badge>
            : data?.endDate
              ? <Badge variant="neutral">Ended {data.endDate}{data?.startDate ? ` (ran from ${data.startDate})` : ""} — 100% to A</Badge>
              : pct > 0
                ? <Badge variant="success">Running — {pct}/{100 - pct}{data?.startDate ? ` since ${data.startDate}` : ""}</Badge>
                : <Badge variant="neutral">Draft — AB_HS_B_PCT=0, everyone sees A</Badge>
        }
      >Home HS Test (old homepage rebuild)</SectionTitle>
      <div style={{ fontSize: 12, color: C.textMuted, marginBottom: 12 }}>
        Homepage ("/") only. A = current homepage (untouched), B = faithful rebuild of the pre-2026
        (HubSpot-era) one-page site, converting through the SAME trial form as A. Preview with
        /?variant3=B (A with /?variant3=A). To start: set AB_HS_B_PCT=50 in .env.production on the
        marketing box and restart (deploy.sh) — and keep AB_FLA_B_PCT=0 while this runs (middleware
        gives FLA priority; two running homepage tests dilute each other). Counts are first-party,
        not GA4. Judge the test on Visitors.
      </div>
      {data?.endDate && (
        <div style={{
          fontSize: 12.5, color: C.textPrimary, marginBottom: 12, padding: "8px 10px",
          background: C.bgSubtle, border: `1px solid ${C.border}`, borderRadius: 6, whiteSpace: "pre-wrap",
        }}>
          {data?.notes?.includes("FINAL")
            ? data.notes.slice(data.notes.indexOf("FINAL"))
            : "Ended — the numbers below are the final results. The variant code and the /?variant3=B preview are kept; raise AB_HS_B_PCT to restart."}
        </div>
      )}
      <div style={{ display: "grid", gridTemplateColumns: "minmax(0,1fr) minmax(0,1fr)", gap: 10 }}>
        {["A", "B"].map(bucket => (
          <div key={bucket} style={{
            padding: 12, borderRadius: 6,
            background: C.bgSubtle, border: `1px solid ${C.border}`,
          }}>
            <div style={{ fontSize: 14, fontWeight: 600, color: C.textPrimary, marginBottom: 8 }}>
              {bucket === "A" ? "A — Current homepage (control)" : "B — Old homepage rebuild"}
            </div>
            {rows.map(r => (
              <div key={r.key} style={{
                display: "flex", justifyContent: "space-between",
                fontSize: 13, color: C.textPrimary, padding: "3px 0",
              }}>
                <span style={{ color: C.textMuted }}>{r.label}</span>
                <span style={{ fontWeight: 600 }}>
                  {(buckets[bucket]?.[r.key] ?? 0).toLocaleString()}
                </span>
              </div>
            ))}
          </div>
        ))}
      </div>
    </Card>
  );
}

// ── "Home Features/Logos/Android" layout test (homepage "/" A/B, test #2) ─────
// Same mechanism as the Home B card above, second slot: cookie da_ab_fla,
// env knob AB_FLA_B_PCT, stats under ab_home_stats experiment='home_fla',
// submits/signups from marketing_leads.ab_home_fla (via /api/ab-fla).
function HomeFlaCard() {
  const [data, setData] = useState(null);
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    fetch("/api/ab-fla")
      .then(r => r.json())
      .then(d => { if (!d.error) setData(d); setLoading(false); })
      .catch(() => setLoading(false));
  }, []);

  const pct = data?.pct ?? 0;
  const buckets = data?.buckets || { A: {}, B: {} };
  const rows = [
    { label: "Visitors (beacon-verified)", key: "visitors" },
    { label: "Assigned (raw, incl. bots)", key: "assignedRaw" },
    { label: "Trial form starts", key: "formStarts" },
    { label: "Form submits", key: "submits" },
    { label: "Trial signups (confirmed)", key: "signups" },
  ];

  return (
    <Card style={{ marginBottom: 20 }}>
      <SectionTitle
        action={
          loading
            ? <Badge variant="neutral">Loading…</Badge>
            : data?.endDate
              ? <Badge variant="neutral">Ended {data.endDate}{data?.startDate ? ` (ran from ${data.startDate})` : ""} — 100% to A</Badge>
              : pct > 0
                ? <Badge variant="success">Running — {pct}/{100 - pct}{data?.startDate ? ` since ${data.startDate}` : ""}</Badge>
                : <Badge variant="neutral">Draft — AB_FLA_B_PCT=0, everyone sees A</Badge>
        }
      >Home Features/Logos/Android Test</SectionTitle>
      <div style={{ fontSize: 12, color: C.textMuted, marginBottom: 12 }}>
        Homepage ("/") only. A = current homepage (untouched), B = copy of A with the features grid
        reworked (3 cards removed, reordered, Android card added), dealer-group logos instead of text
        names, and an Android coming-soon block. Preview with /?variant2=B (A with /?variant2=A).
        To start: set AB_FLA_B_PCT=50 in .env.production on the marketing box and restart (deploy.sh).
        Counts are first-party, not GA4. Judge the test on Visitors.
      </div>
      {data?.endDate && (
        <div style={{
          fontSize: 12.5, color: C.textPrimary, marginBottom: 12, padding: "8px 10px",
          background: C.bgSubtle, border: `1px solid ${C.border}`, borderRadius: 6, whiteSpace: "pre-wrap",
        }}>
          {data?.notes?.includes("FINAL")
            ? data.notes.slice(data.notes.indexOf("FINAL"))
            : "Ended — the numbers below are the final results. The variant code and the /?variant2=B preview are kept; raise AB_FLA_B_PCT to restart."}
        </div>
      )}
      <div style={{ display: "grid", gridTemplateColumns: "minmax(0,1fr) minmax(0,1fr)", gap: 10 }}>
        {["A", "B"].map(bucket => (
          <div key={bucket} style={{
            padding: 12, borderRadius: 6,
            background: C.bgSubtle, border: `1px solid ${C.border}`,
          }}>
            <div style={{ fontSize: 14, fontWeight: 600, color: C.textPrimary, marginBottom: 8 }}>
              {bucket === "A" ? "A — Current homepage (control)" : "B — Features/Logos/Android"}
            </div>
            {rows.map(r => (
              <div key={r.key} style={{
                display: "flex", justifyContent: "space-between",
                fontSize: 13, color: C.textPrimary, padding: "3px 0",
              }}>
                <span style={{ color: C.textMuted }}>{r.label}</span>
                <span style={{ fontWeight: 600 }}>
                  {(buckets[bucket]?.[r.key] ?? 0).toLocaleString()}
                </span>
              </div>
            ))}
          </div>
        ))}
      </div>
    </Card>
  );
}

// ── A/B Experiments ───────────────────────────────────────────────────────────
function ABPanel() {
  const [liveExperiments, setLiveExperiments] = useState(null);
  const [liveLoading, setLiveLoading] = useState(true);
  const [showModal, setShowModal] = useState(false);
  const [toastMsg, setToastMsg] = useState(null);
  // Which results window each experiment card shows. The API's defaultWindow
  // ('since' = after the Home B layout test ended) wins until the user clicks.
  const [expWindow, setExpWindow] = useState({});

  useEffect(() => {
    fetch("/api/ab-data")
      .then(r => r.json())
      .then(data => {
        if (data.live && data.experiments?.length) setLiveExperiments(data.experiments);
        setLiveLoading(false);
      })
      .catch(() => setLiveLoading(false));
  }, []);

  const experiments = liveExperiments || [];
  const isLive = !!liveExperiments;

  const handleNewExperiment = (name) => {
    setShowModal(false);
    if (name) {
      setToastMsg(`Experiment "${name}" started — tracking via hero variant cookie.`);
      setTimeout(() => setToastMsg(null), 4000);
    }
  };

  return (
    <>
      {showModal && <NewExperimentModal onClose={handleNewExperiment} />}

      <HomeHsCard />
      <HomeFlaCard />
      <HomeBCard />

      <Card>
        <SectionTitle
          action={
            <div style={{ display: "flex", gap: 8, alignItems: "center" }}>
              {isLive
                ? <Badge variant="success">Live Data</Badge>
                : liveLoading
                  ? <Badge variant="neutral">Loading…</Badge>
                  : <Badge variant="neutral">No data yet</Badge>
              }
              <SmallButton variant="primary" onClick={() => setShowModal(true)}>+ New Experiment</SmallButton>
            </div>
          }
        >A/B Experiments</SectionTitle>

        {toastMsg && (
          <div style={{
            marginBottom: 12, padding: "10px 14px", borderRadius: 6,
            background: "#e8f5e9", border: "1px solid #c8e6c9",
            fontSize: 13, color: "#2e7d32",
          }}>{toastMsg}</div>
        )}

        {experiments.length === 0 && !liveLoading && (
          <div style={{ fontSize: 13, color: C.textMuted, padding: "16px 0", textAlign: "center" }}>
            No A/B experiments yet. The hero copy test (generic / personalized / dealertype) runs via
            cookie; results appear here once enough traffic is tracked.
          </div>
        )}
        <div style={{ display: "grid", gap: 16 }}>
          {experiments.map(exp => {
            const wins = exp.windows || null;
            const wk = expWindow[exp.id] ?? exp.defaultWindow ?? (wins ? wins[0].key : null);
            const win = wins ? (wins.find(w => w.key === wk) || wins[0]) : null;
            const variants = win ? win.variants : exp.variants;
            const significance = win ? win.significance : exp.significance;
            const winner = win ? win.winner : exp.winner;
            const maxRate = Math.max(...variants.map(v => v.rate || 0), 0.01);
            return (
            <div key={exp.id} style={{
              background: C.bgSubtle, border: `1px solid ${C.border}`,
              borderRadius: 6, padding: 16,
            }}>
              <div style={{ display: "flex", justifyContent: "space-between", alignItems: "center", marginBottom: 10 }}>
                <div>
                  <span style={{ fontWeight: 600, fontSize: 14, color: C.textPrimary }}>{exp.name}</span>
                  <span style={{ fontSize: 12, color: C.textMuted, marginLeft: 10 }}>started {exp.started}</span>
                </div>
                <div style={{ display: "flex", gap: 10, alignItems: "center" }}>
                  <span style={{
                    fontSize: 12,
                    color: significance >= 95 ? C.success
                         : significance >= 70 ? C.warning
                         : C.textMuted,
                  }}>
                    {significance}% confidence
                  </span>
                  <Badge variant={statusVariant(exp.status)}>{statusLabel(exp.status)}</Badge>
                </div>
              </div>

              {wins && (
                <div style={{ display: "flex", gap: 6, marginBottom: 12, flexWrap: "wrap" }}>
                  {wins.map(w => (
                    <button
                      key={w.key}
                      onClick={() => setExpWindow(s => ({ ...s, [exp.id]: w.key }))}
                      style={{
                        fontSize: 12, padding: "4px 10px", borderRadius: 999, cursor: "pointer",
                        border: `1px solid ${w.key === wk ? C.blue : C.border}`,
                        background: w.key === wk ? "#e3f2fd" : C.bgSurface,
                        color: w.key === wk ? C.blue : C.textMuted,
                        fontWeight: w.key === wk ? 600 : 400,
                      }}
                    >{w.label}</button>
                  ))}
                </div>
              )}

              {/* The variant row scrolls INSIDE the card — with many variants
                  a bare repeat(N, 1fr) grid (min-width:auto) used to force the
                  whole page thousands of pixels wide (the Oct-26 scanner junk
                  made this tab render full-bleed at 13,000+px). The API now
                  caps variants to the defined arms; the scroll container is
                  the layout-level guarantee either way. */}
              <div style={{ overflowX: "auto", paddingBottom: 4 }}>
                <div style={{
                  display: "grid",
                  gridTemplateColumns: `repeat(${variants.length}, minmax(200px, 1fr))`,
                  gap: 10,
                }}>
                {variants.map((v, i) => (
                  <div key={i} style={{
                    padding: 12, borderRadius: 6,
                    background: C.bgSurface,
                    border: winner === v.name
                      ? `2px solid ${C.blue}`
                      : `1px solid ${C.border}`,
                  }}>
                    <div style={{ display: "flex", justifyContent: "space-between", marginBottom: 8 }}>
                      <span style={{ fontSize: 14, fontWeight: 500, color: C.textPrimary }}>{v.name}</span>
                      {winner === v.name && <Badge variant="info">Winner</Badge>}
                    </div>
                    <div style={{
                      fontSize: 24, fontWeight: 600,
                      color: winner === v.name ? C.blue : C.textPrimary,
                      marginBottom: 6,
                    }}>
                      {v.rate}%
                    </div>
                    <MiniBar
                      pct={(v.rate / maxRate) * 100}
                      color={winner === v.name ? C.blue : C.blueLight}
                    />
                    <div style={{ fontSize: 12, color: C.textMuted, marginTop: 6 }}>
                      {v.conversions} confirmed signups
                      {typeof v.submits === "number" ? ` · ${v.submits} form submits` : ""}
                      {" / "}{v.visitors.toLocaleString()} impressions
                    </div>
                  </div>
                ))}
                </div>
              </div>

              <div style={{ fontSize: 11, color: C.textMuted, marginTop: 10 }}>
                Rate = confirmed signups / hero impressions (from marketing_leads, retroactive).
                Caveat: a visitor's first pageview always renders Personalized (render fallback);
                the assigned arm only shows from the second pageview on.
              </div>

              {winner && significance >= 90 && (
                <div style={{
                  marginTop: 12, padding: "10px 14px", borderRadius: 6,
                  background: "#e8f5e9", border: `1px solid #c8e6c9`,
                  fontSize: 13, color: "#2e7d32",
                }}>
                  Recommendation: Deploy "{winner}" as new control — {significance}% statistical confidence reached.
                </div>
              )}
            </div>
            );
          })}
        </div>
      </Card>
    </>
  );
}

// ── Conversion Funnel ─────────────────────────────────────────────────────────
// Honest funnel: only Visitors + Trial Signup have an event source today.
// Engaged / Pricing Viewed / Form Started need dedicated PostHog events (not
// wired yet) and render as "not tracked yet" — never invented numbers.
// Converted (trial→paid) lives in da-billing, not the marketing Supabase.
function FunnelPanel({ ga4 = null }) {
  const [data, setData]   = useState(null);
  const [error, setError] = useState(null);
  // Two sources measure this funnel and they will NOT agree: first-party
  // ab_events fire only on the homepage and /lp pages, while GA4 counts
  // sessions across the whole site. Rather than silently pick one, show which
  // is on screen and let it be switched.
  const [source, setSource] = useState(ga4 ? "ga4" : "first-party");

  useEffect(() => {
    fetch("/api/funnel")
      .then(r => r.json())
      .then(d => { if (d.error) setError(d.error); else setData(d); })
      .catch(() => setError("Could not load funnel"));
  }, []);

  const useGa4 = source === "ga4" && !!ga4;

  const visitors = useGa4 ? (ga4.sessions ?? 0)      : (data?.visitors ?? 0);
  const engaged  = useGa4 ? (ga4.engaged ?? 0)       : (data?.engaged ?? 0);
  const pricing  = useGa4 ? (ga4.pricingViews ?? 0)  : (data?.pricingViewed ?? 0);
  // Form Started and Trial Signup used to be a hardcoded 0 on the GA4 side —
  // a zero that read as measured failure when nothing was being measured at
  // all. They are now real GA4 event counts (form_start / trial_signup, sent
  // over the Measurement Protocol). A genuine 0 still shows as "awaiting
  // data", dated, because GA4 cannot be backfilled and any period before
  // instrumentation legitimately has none.
  const formed   = useGa4 ? (ga4.funnel?.formStarts ?? 0) : (data?.formStarted ?? 0);
  const trials   = useGa4 ? (ga4.funnel?.signups ?? 0)    : (data?.trialSignups ?? 0);
  const converted = data?.converted ?? 0;
  const pct = (n) => (visitors > 0 ? Math.round((n / visitors) * 1000) / 10 : 0);

  const instrumentedAt = ga4?.instrumentedAt;
  const sinceLabel = instrumentedAt
    ? new Date(instrumentedAt + "T00:00:00").toLocaleDateString(undefined,
        { month: "short", day: "numeric", year: "numeric" })
    : null;
  // On the GA4 side an instrumented-but-empty step is honest about which it is
  // rather than rendering a number nobody should trust.
  const awaiting = (v) => useGa4 && !v;

  // tracked: live number + bar. untracked: greyed, with the reason.
  const steps = [
    { label: useGa4 ? "Sessions" : "Visitors",
                                       tracked: true,  value: visitors,  pct: 100,            color: C.blue },
    { label: useGa4 ? "Engaged sessions" : "Engaged (30s+)",
                                       tracked: true,  value: engaged,   pct: pct(engaged),   color: C.blueLight },
    { label: useGa4 ? "Pricing pageviews" : "Pricing Viewed",
                                       tracked: true,  value: pricing,   pct: pct(pricing),   color: C.blueLight },
    { label: "Form Started",
      tracked: !awaiting(formed), value: formed, pct: pct(formed ?? 0), color: C.blueLight,
      note: awaiting(formed) && sinceLabel ? `no events yet — instrumented ${sinceLabel}` : undefined },
    { label: "Trial Signup",
      tracked: !awaiting(trials), value: trials, pct: pct(trials), color: C.success,
      note: awaiting(trials) && sinceLabel ? `no events yet — instrumented ${sinceLabel}` : undefined },
    { label: "Converted (trial→paid)", tracked: true,  value: converted, pct: pct(converted), color: C.success },
  ];

  return (
    <Card>
      <SectionTitle action={ga4 ? (
        <div style={{ display: "flex", gap: 6 }}>
          {[["ga4", "GA4"], ["first-party", "First-party"]].map(([id, label]) => (
            <button key={id} onClick={() => setSource(id)} style={{
              height: 28, padding: "0 10px", fontSize: 12,
              background: source === id ? C.blue : C.bgSurface,
              color: source === id ? "#fff" : C.textPrimary,
              border: `1px solid ${source === id ? C.blue : C.border}`,
              borderRadius: 4, cursor: "pointer", fontFamily: "Roboto, sans-serif",
            }}>{label}</button>
          ))}
        </div>
      ) : null}>
        Conversion Funnel — Last 30 Days
      </SectionTitle>
      {error && !useGa4 ? (
        <div style={{ fontSize: 13, color: C.error }}>Could not load funnel — {error}</div>
      ) : (!data && !useGa4) ? (
        <div style={{ fontSize: 13, color: C.textMuted }}>Loading…</div>
      ) : (
        <>
          <div style={{ display: "grid", gap: 10 }}>
            {steps.map((step, i) => (
              <div key={i}>
                <div style={{ display: "flex", justifyContent: "space-between", marginBottom: 4 }}>
                  <span style={{ fontSize: 14, color: step.tracked ? C.textPrimary : C.textMuted }}>
                    {step.label}
                  </span>
                  {step.tracked ? (
                    <span style={{ fontSize: 14, fontWeight: 500, color: C.textPrimary }}>
                      {step.value.toLocaleString()}
                      <span style={{ fontSize: 12, color: C.textMuted, marginLeft: 8 }}>{step.pct}%</span>
                    </span>
                  ) : (
                    <span style={{ fontSize: 12, color: C.textMuted, fontStyle: "italic" }}>
                      {step.note || "not tracked yet"}
                    </span>
                  )}
                </div>
                {step.tracked && <MiniBar pct={step.pct} height={8} color={step.color} />}
              </div>
            ))}
          </div>
          <div style={{ fontSize: 12, color: C.textMuted, marginTop: 14, lineHeight: 1.5 }}>
            Stage counts are per-visit events (raw, not de-duplicated by session). Trial→paid lags signup
            by up to the trial length, so Converted is a rolling count, not a same-cohort rate.
            {useGa4 && sinceLabel && (
              <>
                {" "}On the GA4 side, Form Started and Trial Signup read the{" "}
                <code>trial_form_start</code> and <code>trial_signup</code> events, sent
                server-side since {sinceLabel}; <code>trial_signup</code> fires at email
                confirmation, not at form submit. GA4&apos;s own site-wide{" "}
                <code>form_start</code> (enhanced measurement, every form on the site) is
                deliberately not used here.
                {ga4?.firstParty && (
                  <>
                    {" "}First-party over the same window:{" "}
                    <strong>{ga4.firstParty.leads.toLocaleString()}</strong> leads submitted,{" "}
                    <strong>{ga4.firstParty.confirmedLeads.toLocaleString()}</strong> confirmed
                    — confirmed is the number a trial signup actually means.
                  </>
                )}
              </>
            )}
          </div>
        </>
      )}
    </Card>
  );
}

// ── Analyst brief summary (replaced the old "AI Insights" panel) ────────────
// The AI Insights panel ran its own one-shot prompt over a thin slice of
// Supabase data and returned a flat list of sentences with no evidence, no
// severity and no persistence. The Analyst does the same job properly — it
// reads Ads, Search Console and GA4 together, cites real numbers, and stores
// every run. Two features answering one question, one of them worse, is how
// the worse one goes three months without anyone noticing it was broken.
//
// This card reads the latest stored brief. It never triggers a run: the
// Analyst tab owns that, so there is exactly one place a run can start.
function AnalystBriefCard({ onGoToAnalyst }) {
  const [data, setData] = useState(null);

  useEffect(() => {
    fetch("/api/analyst/latest").then(r => r.json()).then(setData)
      .catch(() => setData({ analysis: null }));
  }, []);

  const a = data?.analysis;
  const brief = a?.brief;
  const findings = brief?.findings || [];
  const recs = brief?.recommendations || [];
  const sevVariant = { critical: "error", warning: "warning", opportunity: "info", info: "neutral" };

  return (
    <Card>
      <SectionTitle action={
        <SmallButton variant="primary" onClick={onGoToAnalyst}>Open Analyst</SmallButton>
      }>
        Latest analyst brief
      </SectionTitle>

      {!data && <div style={{ fontSize: 13, color: C.textMuted }}>Loading…</div>}

      {data && !a && (
        <div style={{ fontSize: 13, color: C.textMuted }}>
          No analyst run yet — open the Analyst tab and run one. It reads Google Ads,
          Search Console and Analytics together and cites the numbers behind every finding.
        </div>
      )}

      {a && (
        <div style={{ display: "grid", gap: 12 }}>
          <div style={{ display: "flex", gap: 8, alignItems: "center", flexWrap: "wrap" }}>
            <Badge variant={a.status === "ok" ? "success" : "warning"}>{a.status}</Badge>
            <span style={{ fontSize: 11, color: C.textMuted }}>
              {new Date(a.created_at).toLocaleString()} · {a.model}
            </span>
          </div>

          {brief?.summary && (
            <div style={{ fontSize: 13, color: C.textPrimary, lineHeight: 1.6 }}>
              {brief.summary}
            </div>
          )}

          {findings.length > 0 && (
            <div style={{ display: "grid", gap: 6 }}>
              {findings.slice(0, 3).map((f, i) => (
                <div key={i} style={{
                  background: C.bgSubtle, border: `1px solid ${C.border}`,
                  borderRadius: 4, padding: "8px 12px", fontSize: 12,
                }}>
                  <div style={{ display: "flex", gap: 8, alignItems: "center", marginBottom: 4 }}>
                    <Badge variant={sevVariant[f.severity] || "neutral"}>{f.severity}</Badge>
                    <span style={{ fontWeight: 500, color: C.textPrimary }}>{f.title}</span>
                  </div>
                  <div style={{ color: C.textMuted, lineHeight: 1.5 }}>{f.evidence}</div>
                </div>
              ))}
            </div>
          )}

          <div style={{ fontSize: 11, color: C.textMuted }}>
            {findings.length} finding(s) · {recs.length} recommendation(s) — full brief on the Analyst tab.
          </div>
        </div>
      )}
    </Card>
  );
}

// ── Blog Queue + Editor + Archive ─────────────────────────────────────────────
// Full lifecycle: draft → published → (unpublish → draft | archive → 410/301),
// with revisions on every published save / publish, a review-by watchlist,
// and slug-rename 301s. Posts are MDX files; revisions live in Supabase
// (blog_post_revisions, migration 023).
const charCount = (s, max) => {
  const n = (s || "").length;
  return <span style={{ fontSize: 11, color: n > max ? C.error : C.textMuted }}>{n}/{max}</span>;
};

const fieldStyle = {
  width: "100%", boxSizing: "border-box", border: `1px solid ${C.border}`,
  borderRadius: 4, padding: "7px 10px", fontSize: 13, fontFamily: "Roboto, sans-serif",
  color: C.textPrimary, background: "#fff",
};

function FieldLabel({ children, right }) {
  return (
    <div style={{ display: "flex", justifyContent: "space-between", alignItems: "baseline", margin: "10px 0 4px" }}>
      <span style={{ fontSize: 12, fontWeight: 600, color: C.textSecondary }}>{children}</span>
      {right || null}
    </div>
  );
}

function BlogEditor({ slug, onClose, onSaved }) {
  const [post, setPost]       = useState(null);     // { slug, status, frontmatter, body }
  const [revisions, setRevisions] = useState([]);
  const [showRevisions, setShowRevisions] = useState(false);
  const [busy, setBusy]       = useState(false);
  const [msg, setMsg]         = useState(null);
  const [err, setErr]         = useState(null);

  // Phrasly humanize: pre-humanize body held for Undo until the next save or
  // close; humanizedPending rides on the next save to stamp provenance.
  const [preHumanize, setPreHumanize] = useState(null);
  const [humanizedPending, setHumanizedPending] = useState(false);
  const [humanizing, setHumanizing] = useState(false);
  const bodyRef = useRef(null);

  // form fields
  const [f, setF] = useState(null);
  const set = (k, v) => setF(prev => ({ ...prev, [k]: v }));

  useEffect(() => {
    fetch(`/api/blog-get?slug=${encodeURIComponent(slug)}`)
      .then(r => r.json())
      .then(data => {
        if (data.error) { setErr(data.error); return; }
        setPost(data);
        const fm = data.frontmatter || {};
        setF({
          title: fm.title || "", slug: data.slug,
          metaTitle: fm.metaTitle || "", metaDescription: fm.metaDescription || "",
          excerpt: fm.excerpt || "", featured: !!fm.featured,
          updateNotice: fm.updateNotice || "", editorNote: fm.editorNote || "",
          reviewBy: fm.reviewBy || "", body: data.body || "", changeSummary: "",
        });
      })
      .catch(e => setErr(String(e)));
    fetch(`/api/blog-revisions?slug=${encodeURIComponent(slug)}`)
      .then(r => r.json()).then(d => setRevisions(d.revisions || [])).catch(() => {});
  }, [slug]);

  const slugChanged = f && f.slug !== slug;
  const isPublished = post?.status === "published";

  const save = async (action) => {
    setBusy(true); setMsg(null); setErr(null);
    try {
      const res = await fetch("/api/blog-update", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          slug, action,
          newSlug: slugChanged ? f.slug : undefined,
          title: f.title, metaTitle: f.metaTitle, metaDescription: f.metaDescription,
          excerpt: f.excerpt, featured: f.featured, body: f.body,
          updateNotice: f.updateNotice, editorNote: f.editorNote, reviewBy: f.reviewBy,
          changeSummary: f.changeSummary,
          humanized: humanizedPending || undefined,
        }),
      });
      const data = await res.json();
      if (!res.ok || data.error) throw new Error(data.error || `HTTP ${res.status}`);
      setPreHumanize(null); setHumanizedPending(false);
      const parts = [`Saved${data.status === "published" ? " (live)" : " as draft"}.`];
      if (data.renamedFrom) parts.push(`Slug changed — /blog/${data.renamedFrom} now 301s to /blog/${data.slug}.`);
      if (data.indexing) parts.push(data.indexing.ok ? "Re-submitted to Google." : `Indexing submit failed (${data.indexing.detail || "see logs"}).`);
      setMsg(parts.join(" "));
      onSaved(data.slug);
    } catch (e) { setErr(`Save failed — ${e.message}`); }
    setBusy(false);
  };

  const unpublish = async () => {
    if (!window.confirm("Unpublish this post? It goes back to draft (noindex preview), leaves the blog index + sitemap, and Google is told the URL was removed.")) return;
    setBusy(true); setErr(null);
    try {
      const res = await fetch("/api/blog-unpublish", {
        method: "POST", headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ slug }),
      });
      const data = await res.json();
      if (!res.ok || data.error) throw new Error(data.error || `HTTP ${res.status}`);
      setMsg("Unpublished — the post is a draft again.");
      onSaved(slug);
      setPost(p => ({ ...p, status: "draft" }));
    } catch (e) { setErr(`Unpublish failed — ${e.message}`); }
    setBusy(false);
  };

  const humanize = async () => {
    const words = (f.body || "").trim().split(/\s+/).filter(Boolean).length;
    if (!window.confirm(
      `Humanize the body with Phrasly?\n\n~${words.toLocaleString()} words will be sent to Phrasly and billed against your Phrasly credits (billed per word). Headings, links, code, tables and brand names are protected — only prose is rewritten.\n\nThe result replaces the Body below for review. Nothing is saved until you click Save.`
    )) return;
    setBusy(true); setHumanizing(true); setErr(null); setMsg(null);
    try {
      const res = await fetch("/api/blog/humanize", {
        method: "POST", headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ slug, body: f.body }),
      });
      const data = await res.json();
      if (!res.ok || data.error) throw new Error(data.error || `HTTP ${res.status}`);
      setPreHumanize(f.body);
      setHumanizedPending(true);
      setF(prev => ({
        ...prev, body: data.body,
        changeSummary: prev.changeSummary ? prev.changeSummary : "Humanized via Phrasly",
      }));
      setMsg(`Humanized ${data.wordsSent.toLocaleString()} words in ${data.chunks} chunk${data.chunks === 1 ? "" : "s"} — review the Body before saving.`);
    } catch (e) { setErr(`Humanize failed — ${e.message}`); }
    setBusy(false); setHumanizing(false);
  };

  // Select the next unresolved [ALLAN: …] note in the Body textarea.
  const jumpToPlaceholder = () => {
    const ta = bodyRef.current;
    if (!ta) return;
    const text = ta.value || "";
    const from = ta.selectionEnd || 0;
    const re = /\[ALLAN:[^\]]*\]/g;
    let m, next = null;
    while ((m = re.exec(text))) { if (m.index >= from) { next = m; break; } }
    if (!next) { re.lastIndex = 0; next = re.exec(text); } // wrap to the first
    if (next) {
      ta.focus();
      ta.setSelectionRange(next.index, next.index + next[0].length);
      const lineNo = text.slice(0, next.index).split("\n").length;
      ta.scrollTop = Math.max(0, (lineNo - 3) * 18);
    }
  };

  const undoHumanize = () => {
    if (preHumanize == null) return;
    setF(prev => ({
      ...prev, body: preHumanize,
      changeSummary: prev.changeSummary === "Humanized via Phrasly" ? "" : prev.changeSummary,
    }));
    setPreHumanize(null); setHumanizedPending(false);
    setMsg("Restored the pre-humanize body — nothing was saved.");
  };

  const restoreRevision = (rev) => {
    const fm = rev.frontmatter || {};
    setF(prev => ({
      ...prev,
      title: rev.title ?? fm.title ?? prev.title,
      metaTitle: rev.meta_title ?? fm.metaTitle ?? "",
      metaDescription: rev.meta_description ?? fm.metaDescription ?? "",
      excerpt: fm.excerpt ?? prev.excerpt,
      updateNotice: fm.updateNotice ?? "",
      editorNote: fm.editorNote ?? "",
      reviewBy: fm.reviewBy ?? "",
      featured: !!fm.featured,
      body: rev.body || prev.body,
      changeSummary: `Restored revision from ${new Date(rev.saved_at).toLocaleString()}`,
    }));
    setShowRevisions(false);
    setMsg(`Loaded revision from ${new Date(rev.saved_at).toLocaleString()} into the editor — review, then save. Nothing is published until you do.`);
  };

  if (err && !f) return (
    <Card><SectionTitle action={<SmallButton onClick={onClose}>Close</SmallButton>}>Edit post</SectionTitle>
      <div style={{ fontSize: 13, color: C.error, padding: 12 }}>{err}</div></Card>
  );
  if (!f) return (
    <Card><SectionTitle>Edit post</SectionTitle>
      <div style={{ fontSize: 13, color: C.textMuted, padding: 12 }}>Loading…</div></Card>
  );

  const placeholders = findPlaceholders(f.body);

  return (
    <Card>
      <SectionTitle action={
        <div style={{ display: "flex", gap: 8, alignItems: "center", flexWrap: "wrap", justifyContent: "flex-end" }}>
          <Badge variant={isPublished ? "success" : "warning"}>{isPublished ? "Published" : "Draft"}</Badge>
          <SmallButton variant="secondary" disabled={busy} onClick={humanize}
            title="Humanize with Phrasly"
            style={{ whiteSpace: "nowrap", display: "inline-flex", alignItems: "center", gap: 6 }}>
            {humanizing ? <><Spinner /> Humanizing…</> : <><WandIcon /> Humanize</>}
          </SmallButton>
          <SmallButton onClick={() => window.open(`/blog/${slug}`, "_blank")} disabled={humanizing}
            style={{ whiteSpace: "nowrap" }}>Preview</SmallButton>
          <SmallButton onClick={onClose} disabled={humanizing}
            style={{ whiteSpace: "nowrap" }}>Close</SmallButton>
        </div>
      }>Edit: {f.title || slug}</SectionTitle>

      {msg && <div style={{ fontSize: 12, color: C.success, padding: "4px 0" }}>{msg}</div>}
      {err && <div style={{ fontSize: 12, color: C.error, padding: "4px 0" }}>{err}</div>}

      <div style={{ display: "grid", gridTemplateColumns: "2fr 1fr", gap: 10 }}>
        <div>
          <FieldLabel>Title</FieldLabel>
          <input style={fieldStyle} value={f.title} onChange={e => set("title", e.target.value)} />
        </div>
        <div>
          <FieldLabel right={slugChanged && isPublished
            ? <span style={{ fontSize: 11, color: C.warning, fontWeight: 600 }}>old URL will 301 →</span>
            : null}>Slug</FieldLabel>
          <input style={{ ...fieldStyle, fontFamily: "monospace", fontSize: 12 }} value={f.slug}
            onChange={e => set("slug", e.target.value)} />
          {slugChanged && (
            <div style={{ fontSize: 11, color: isPublished ? C.warning : C.textMuted, marginTop: 3 }}>
              {isPublished
                ? `Changing a published slug: /blog/${slug} will permanently redirect to the new URL, and Google is told the old URL is gone.`
                : "Draft slug change — the file is renamed, no redirect needed."}
            </div>
          )}
        </div>
      </div>

      <div style={{ display: "grid", gridTemplateColumns: "1fr 1fr", gap: 10 }}>
        <div>
          <FieldLabel right={charCount(f.metaTitle, 60)}>Meta title (optional — overrides title in &lt;title&gt;)</FieldLabel>
          <input style={fieldStyle} value={f.metaTitle} onChange={e => set("metaTitle", e.target.value)} />
        </div>
        <div>
          <FieldLabel right={charCount(f.metaDescription, 155)}>Meta description</FieldLabel>
          <input style={fieldStyle} value={f.metaDescription} onChange={e => set("metaDescription", e.target.value)} />
        </div>
      </div>

      <FieldLabel>Update notice <span style={{ fontWeight: 400, color: C.textMuted }}>(public — banner at the top of the post when set)</span></FieldLabel>
      <textarea style={{ ...fieldStyle, minHeight: 44 }} value={f.updateNotice}
        placeholder={'e.g. "Updated Nov 2026: the FTC CARS Rule was vacated in January 2025; this post has been revised."'}
        onChange={e => set("updateNotice", e.target.value)} />

      <FieldLabel right={preHumanize != null ? (
        <a href="#" onClick={e => { e.preventDefault(); undoHumanize(); }}
          style={{ fontSize: 11, color: C.warning, fontWeight: 600 }}>
          Undo humanize
        </a>
      ) : null}>Body (MDX — same format the generator produces)</FieldLabel>
      {placeholders.length > 0 && (
        <div style={{
          display: "flex", alignItems: "center", gap: 10,
          background: BADGE.warning.bg, border: "1px solid #ffcc80", borderRadius: 4,
          padding: "6px 10px", marginBottom: 6,
        }}>
          <span style={{ fontSize: 12, fontWeight: 700, color: BADGE.warning.text, whiteSpace: "nowrap" }}>
            {placeholders.length} note{placeholders.length === 1 ? "" : "s"} to resolve
          </span>
          <span style={{ fontSize: 11, color: C.textMuted, flex: 1, minWidth: 0, overflow: "hidden", textOverflow: "ellipsis", whiteSpace: "nowrap" }}>
            Publishing is blocked until these [ALLAN: …] notes are removed.
          </span>
          <SmallButton onClick={jumpToPlaceholder} style={{ whiteSpace: "nowrap" }}>Jump to next</SmallButton>
        </div>
      )}
      <textarea ref={bodyRef} style={{ ...fieldStyle, minHeight: 320, fontFamily: "monospace", fontSize: 12, lineHeight: 1.5 }}
        value={f.body} onChange={e => set("body", e.target.value)} />

      <div style={{ display: "grid", gridTemplateColumns: "2fr 1fr 1fr", gap: 10 }}>
        <div>
          <FieldLabel>Editor note <span style={{ fontWeight: 400, color: C.textMuted }}>(internal, never rendered)</span></FieldLabel>
          <input style={fieldStyle} value={f.editorNote} onChange={e => set("editorNote", e.target.value)} />
        </div>
        <div>
          <FieldLabel>Review by <span style={{ fontWeight: 400, color: C.textMuted }}>(internal)</span></FieldLabel>
          <input type="date" style={fieldStyle} value={f.reviewBy} onChange={e => set("reviewBy", e.target.value)} />
        </div>
        <div>
          <FieldLabel>Featured (footer)</FieldLabel>
          <label style={{ display: "flex", alignItems: "center", gap: 6, fontSize: 13, color: C.textPrimary, paddingTop: 6 }}>
            <input type="checkbox" checked={f.featured} onChange={e => set("featured", e.target.checked)} />
            Show in homepage footer
          </label>
        </div>
      </div>

      {isPublished && (
        <div>
          <FieldLabel>Change summary <span style={{ fontWeight: 400, color: C.textMuted }}>(stored on the revision)</span></FieldLabel>
          <input style={fieldStyle} value={f.changeSummary}
            placeholder='e.g. "Removed CARS Rule claim — rule vacated 5th Cir. Jan 2025"'
            onChange={e => set("changeSummary", e.target.value)} />
        </div>
      )}

      <div style={{ display: "flex", gap: 8, marginTop: 14, flexWrap: "wrap", alignItems: "center" }}>
        {!isPublished && <>
          <SmallButton variant="secondary" disabled={busy} onClick={() => save("save")}>Save Draft</SmallButton>
          <SmallButton variant="primary" disabled={busy} onClick={() => {
            const ph = findPlaceholders(f.body);
            if (ph.length > 0) {
              setErr(`Can't publish — ${ph.length} unresolved editor note${ph.length === 1 ? "" : "s"}: ${ph.join("  ")}. Resolve ${ph.length === 1 ? "it" : "them"} (Save Draft is fine), then publish.`);
              return;
            }
            if (window.confirm("Save & publish this post live?")) save("publish");
          }}>Save &amp; Publish</SmallButton>
        </>}
        {isPublished && <>
          <SmallButton variant="primary" disabled={busy} onClick={() => save("save")}>Save Changes</SmallButton>
          <SmallButton variant="secondary" disabled={busy} onClick={unpublish}>Unpublish</SmallButton>
        </>}
        <SmallButton variant="secondary" onClick={() => setShowRevisions(s => !s)}>
          {showRevisions ? "Hide revisions" : `Revisions (${revisions.length})`}
        </SmallButton>
        {busy && <span style={{ fontSize: 12, color: C.textMuted }}>Working…</span>}
      </div>

      {showRevisions && (
        <div style={{ marginTop: 12, border: `1px solid ${C.border}`, borderRadius: 4, padding: 10 }}>
          {revisions.length === 0 && (
            <div style={{ fontSize: 12, color: C.textMuted }}>
              No revisions yet. Revisions are written on publish and on every save of a published post.
            </div>
          )}
          {revisions.map(rev => (
            <div key={rev.id} style={{ display: "flex", justifyContent: "space-between", alignItems: "center", padding: "6px 0", borderBottom: `1px solid ${C.border}` }}>
              <div style={{ fontSize: 12, color: C.textPrimary }}>
                <strong>{rev.event}</strong> · {new Date(rev.saved_at).toLocaleString()} · {rev.saved_by || "admin"}
                {rev.change_summary && <span style={{ color: C.textMuted }}> — {rev.change_summary}</span>}
              </div>
              <SmallButton onClick={() => restoreRevision(rev)}>Restore</SmallButton>
            </div>
          ))}
        </div>
      )}
    </Card>
  );
}

function ArchiveModal({ post, publishedPosts, onClose, onDone }) {
  const [reason, setReason] = useState("");
  const [redirect, setRedirect] = useState("");
  const [busy, setBusy] = useState(false);
  const [err, setErr] = useState(null);

  const archive = async () => {
    if (!reason.trim()) { setErr("A reason is required."); return; }
    setBusy(true); setErr(null);
    try {
      const res = await fetch("/api/blog-archive", {
        method: "POST", headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ slug: post.slug, reason, redirectSlug: redirect || undefined }),
      });
      const data = await res.json();
      if (!res.ok || data.error) throw new Error(data.error || `HTTP ${res.status}`);
      onDone(data);
    } catch (e) { setErr(`Archive failed — ${e.message}`); setBusy(false); }
  };

  return (
    <div style={{ position: "fixed", inset: 0, background: "rgba(42,43,60,0.5)", zIndex: 300, display: "flex", alignItems: "center", justifyContent: "center" }}>
      <div style={{ background: "#fff", borderRadius: 6, padding: 24, width: 520, maxWidth: "92vw" }}>
        <div style={{ fontSize: 16, fontWeight: 700, color: C.textPrimary, marginBottom: 6 }}>
          Archive “{post.title}”
        </div>
        <div style={{ fontSize: 12, color: C.textMuted, marginBottom: 12 }}>
          Removes it from the blog index, related posts, footer, and sitemap, and tells Google the URL is gone.
          {" "}With a redirect target the old URL 301s there; without one it returns 410 Gone with a retired-article page.
        </div>
        <FieldLabel>Reason (required)</FieldLabel>
        <textarea style={{ ...fieldStyle, minHeight: 56 }} value={reason}
          placeholder='e.g. "CARS Rule vacated 5th Cir. Jan 2025 — superseded by the post-CARS disclosure post"'
          onChange={e => setReason(e.target.value)} />
        <FieldLabel>Redirect old URL to (optional)</FieldLabel>
        <select style={fieldStyle} value={redirect} onChange={e => setRedirect(e.target.value)}>
          <option value="">No redirect — return 410 Gone</option>
          {publishedPosts.filter(p => p.slug !== post.slug).map(p => (
            <option key={p.slug} value={p.slug}>{p.title}</option>
          ))}
        </select>
        {err && <div style={{ fontSize: 12, color: C.error, marginTop: 8 }}>{err}</div>}
        <div style={{ display: "flex", gap: 8, justifyContent: "flex-end", marginTop: 16 }}>
          <SmallButton onClick={onClose}>Cancel</SmallButton>
          <SmallButton variant="danger" disabled={busy} onClick={archive}>{busy ? "Archiving…" : "Archive post"}</SmallButton>
        </div>
      </div>
    </div>
  );
}

function BlogQueue() {
  const [posts, setPosts] = useState(null);
  const [loading, setLoading] = useState(true);
  const [publishing, setPublishing] = useState(null); // slug in flight
  const [msg, setMsg] = useState(null);
  // slug in the editor; ?edit=<slug> deep-links straight into it (consumed
  // once — the param is stripped so a later reload doesn't force it back open).
  const [editing, setEditing] = useState(() => {
    try {
      const url = new URL(window.location.href);
      const e = url.searchParams.get("edit");
      if (e) {
        url.searchParams.delete("edit");
        window.history.replaceState({}, "", url.toString());
      }
      return e || null;
    } catch { return null; }
  });
  const [archiving, setArchiving] = useState(null);   // post in the archive modal
  const [showArchived, setShowArchived] = useState(false);

  const load = () => {
    fetch("/api/blog-list")
      .then(r => r.json())
      .then(data => { setPosts(data.posts || []); setLoading(false); })
      .catch(() => setLoading(false));
  };
  useEffect(load, []);

  const publish = async (post) => {
    if (!window.confirm(`Publish "${post.title}" live to the blog?\n\nThis sets today as the publish date, adds it to the blog index + sitemap, and submits the URL to Google.`)) return;
    setPublishing(post.slug); setMsg(null);
    try {
      const res = await fetch("/api/blog-publish", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ slug: post.slug }),
      });
      const data = await res.json();
      if (!res.ok || data.error) throw new Error(data.error || `HTTP ${res.status}`);
      const idx = data.indexing?.ok
        ? "submitted to Google Indexing API"
        : `live, but indexing submit failed (${data.indexing?.detail || "see logs"}) — sitemap still covers it`;
      setMsg(`Published ${data.url} — ${idx}.`);
      load();
    } catch (e) {
      setMsg(`Publish failed — ${e.message}`);
    }
    setPublishing(null);
  };

  const [socialing, setSocialing] = useState(null); // slug being queued for social
  const queueSocial = async (post) => {
    setSocialing(post.slug); setMsg(null);
    try {
      const res = await fetch("/api/social-schedule", {
        method: "POST", headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ slug: post.slug }),
      });
      const data = await res.json().catch(() => ({}));
      if (!res.ok || data.error) throw new Error(data.error || `HTTP ${res.status}`);
      if (data.created?.length) {
        setMsg(`LinkedIn post drafted → review it in the Social Queue (pending until you Approve).`);
      } else {
        setMsg(`Nothing queued — ${data.skipped?.[0]?.reason || "already in the queue"}.`);
      }
      window.dispatchEvent(new Event("da-social-queue-changed"));
    } catch (e) {
      setMsg(`Social queue failed — ${e.message}`);
    }
    setSocialing(null);
  };

  const restore = async (post) => {
    if (!window.confirm(`Restore "${post.title}" to DRAFT? It must be re-reviewed and re-published before going live again.`)) return;
    setMsg(null);
    try {
      const res = await fetch("/api/blog-restore", {
        method: "POST", headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ slug: post.slug }),
      });
      const data = await res.json();
      if (!res.ok || data.error) throw new Error(data.error || `HTTP ${res.status}`);
      setMsg(`Restored "${post.title}" to draft.`);
      load();
    } catch (e) { setMsg(`Restore failed — ${e.message}`); }
  };

  if (editing) {
    return <BlogEditor slug={editing} onClose={() => { setEditing(null); load(); }}
      onSaved={(newSlug) => { if (newSlug !== editing) setEditing(newSlug); load(); }} />;
  }

  const list = posts || [];
  const active = list.filter(p => p.status !== "archived");
  const overdue = active.filter(p => p.reviewOverdue);
  const archived = list.filter(p => p.status === "archived");
  const publishedPosts = list.filter(p => p.status === "published");
  const drafts = active.filter(p => p.status === "draft").length;

  const row = (post, i, last, extra) => (
    <div key={post.slug} style={{
      display: "flex", alignItems: "center", justifyContent: "space-between",
      minWidth: 0,
      padding: "10px 0", borderBottom: !last ? `1px solid ${C.border}` : "none",
    }}>
      <div style={{ flex: 1, minWidth: 0, paddingRight: 12 }}>
        <a href={post.url} target="_blank" rel="noreferrer" style={{
          fontSize: 14, color: C.textPrimary, textDecoration: "none", display: "block",
          whiteSpace: "nowrap", overflow: "hidden", textOverflow: "ellipsis",
        }}>
          {post.title || post.slug}
        </a>
        <div style={{ fontSize: 12, color: C.textMuted, marginTop: 2 }}>
          {post.date}
          {post.updatedAt ? ` · updated ${post.updatedAt}` : ""}
          {post.featured ? " · featured" : ""}
          {post.updateNotice ? " · has update notice" : ""}
          {post.reviewBy && !post.reviewOverdue ? ` · review by ${post.reviewBy}` : ""}
          {post.status === "archived" && post.archivedReason
            ? ` · archived ${post.archivedAt}: ${post.archivedReason}${post.archiveRedirectSlug ? ` → /blog/${post.archiveRedirectSlug}` : " (410)"}`
            : ""}
        </div>
      </div>
      <div style={{ display: "flex", alignItems: "center", gap: 8, flexShrink: 0 }}>
        {post.reviewOverdue && <Badge variant="warning">Review overdue</Badge>}
        <Badge variant={post.status === "published" ? "success" : post.status === "draft" ? "warning" : "neutral"}>
          {post.status === "published" ? "Published" : post.status === "draft" ? "Draft" : "Archived"}
        </Badge>
        {extra}
      </div>
    </div>
  );

  const activeButtons = (post) => (
    <>
      <SmallButton onClick={() => setEditing(post.slug)}>Edit</SmallButton>
      <SmallButton onClick={() => window.open(post.url, "_blank")}>Preview</SmallButton>
      {post.status === "draft" && (
        <SmallButton variant="primary" disabled={publishing === post.slug} onClick={() => publish(post)}>
          {publishing === post.slug ? "Publishing…" : "Publish"}
        </SmallButton>
      )}
      {post.status === "published" && (
        <SmallButton disabled={socialing === post.slug} onClick={() => queueSocial(post)}>
          {socialing === post.slug ? "Queuing…" : "LinkedIn post"}
        </SmallButton>
      )}
      <SmallButton variant="danger" onClick={() => setArchiving(post)}>Archive</SmallButton>
    </>
  );

  return (
    <Card>
      <SectionTitle
        action={<Badge variant="neutral">{loading ? "Loading…" : `${active.length} posts · ${drafts} drafts · ${archived.length} archived`}</Badge>}
      >Blog Queue</SectionTitle>
      {msg && (
        <div style={{ fontSize: 12, color: /failed/.test(msg) ? C.error : C.success, padding: "4px 0 8px" }}>
          {msg}
        </div>
      )}

      {overdue.length > 0 && (
        <div style={{ background: "#fff3e0", border: "1px solid #ffb74d", borderRadius: 4, padding: "8px 12px", marginBottom: 10 }}>
          <div style={{ fontSize: 12, fontWeight: 700, color: "#e65100", marginBottom: 4 }}>
            ⚠ {overdue.length} post{overdue.length > 1 ? "s" : ""} past the review-by date — re-verify cited laws/rules/cases
          </div>
          {overdue.map((p, i) => row(p, i, i === overdue.length - 1, activeButtons(p)))}
        </div>
      )}

      {!loading && active.length === 0 && (
        <div style={{ fontSize: 13, color: C.textMuted, padding: "16px 0", textAlign: "center" }}>
          No posts yet. Author one in the Blog Generator above.
        </div>
      )}
      {/* minmax(0,1fr): a grid's auto track grows to the rows' min-content
          (long nowrap title + 5 buttons), overflowing the card. */}
      <div style={{ display: "grid", gap: 0, gridTemplateColumns: "minmax(0,1fr)" }}>
        {active.filter(p => !p.reviewOverdue).map((post, i, arr) => row(post, i, i === arr.length - 1, activeButtons(post)))}
      </div>

      {archived.length > 0 && (
        <div style={{ marginTop: 14 }}>
          <button onClick={() => setShowArchived(s => !s)} style={{
            background: "none", border: "none", cursor: "pointer", padding: 0,
            fontSize: 12, fontWeight: 700, color: C.textSecondary,
          }}>
            {showArchived ? "▾" : "▸"} Archived ({archived.length})
          </button>
          {showArchived && (
            <div style={{ marginTop: 6, opacity: 0.85 }}>
              {archived.map((post, i) => row(post, i, i === archived.length - 1,
                <SmallButton onClick={() => restore(post)}>Restore</SmallButton>
              ))}
            </div>
          )}
        </div>
      )}

      {archiving && (
        <ArchiveModal post={archiving} publishedPosts={publishedPosts}
          onClose={() => setArchiving(null)}
          onDone={(data) => {
            setArchiving(null);
            setMsg(`Archived — old URL now ${data.redirect ? `301s to /blog/${data.redirect}` : "returns 410 Gone"}; Google notified (URL_DELETED${data.indexing?.ok ? "" : " submit failed — see logs"}).`);
            load();
          }} />
      )}
    </Card>
  );
}

// ── Social Queue ──────────────────────────────────────────────────────────────
function SocialQueue() {
  const [data, setData] = useState(null);   // { posts, posting }
  const [loading, setLoading] = useState(true);
  const [busyId, setBusyId] = useState(null);
  const [editId, setEditId] = useState(null);
  const [editText, setEditText] = useState("");
  const [msg, setMsg] = useState(null);
  const [msgTone, setMsgTone] = useState("error"); // "error" | "info"
  const [dryRuns, setDryRuns] = useState({});      // post id → composed rest/posts payload

  const load = () => {
    fetch("/api/social-queue")
      .then(r => r.json())
      .then(d => { setData(d.posts ? d : { posts: [], posting: null }); setLoading(false); })
      .catch(() => setLoading(false));
  };
  useEffect(() => {
    load();
    // Surface the OAuth callback's outcome (/admin?linkedin=connected|error).
    const params = new URLSearchParams(window.location.search);
    const li = params.get("linkedin");
    if (li === "connected") {
      setMsgTone("info");
      setMsg(`LinkedIn connected${params.get("account") ? ` as ${params.get("account")}` : ""}.`);
    } else if (li === "error") {
      setMsgTone("error");
      setMsg(`LinkedIn connect failed — ${params.get("reason") || "unknown error"}`);
    }
    // The Blog Queue's "LinkedIn post" button announces new rows.
    window.addEventListener("da-social-queue-changed", load);
    return () => window.removeEventListener("da-social-queue-changed", load);
  }, []);

  const act = async (id, action, content) => {
    setBusyId(id); setMsg(null); setMsgTone("error");
    try {
      const res = await fetch("/api/social-queue", {
        method: "PATCH", headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ id, action, content }),
      });
      const d = await res.json().catch(() => ({}));
      if (!res.ok || d.error) throw new Error(d.error || `HTTP ${res.status}`);
      if (d.dryRun) {
        setDryRuns(prev => ({ ...prev, [id]: d.dryRun }));
        setMsgTone("info");
        setMsg("Dry run — payload composed below, nothing was sent to LinkedIn (LINKEDIN_POSTING_ENABLED=false).");
      } else if (d.warning) {
        setMsgTone("info");
        setMsg(d.warning);
      } else if (d.publishError) {
        setMsg(`LinkedIn publish failed — ${d.publishError}`);
      }
      setEditId(null);
      load();
    } catch (e) {
      setMsg(`${action} failed — ${e.message}`);
    }
    setBusyId(null);
  };

  const posts = data?.posts || [];
  const posting = data?.posting;

  // Soft pacing guard: when this click would REALLY post (posting enabled +
  // connected) and another LinkedIn post went out inside 24h, warn first —
  // but never block (OK proceeds). Dry-run / disconnected approvals skip it:
  // nothing is sent then.
  const approve = (post) => {
    const wouldPost = posting?.postingEnabled && posting?.connected
      && (post.platform || "linkedin") === "linkedin";
    if (wouldPost && posting?.lastPublishedAt) {
      const ms = Date.now() - new Date(posting.lastPublishedAt).getTime();
      if (ms >= 0 && ms < 24 * 60 * 60 * 1000) {
        const hours = Math.max(1, Math.round(ms / 3600000));
        if (!window.confirm(
          `Heads up: a LinkedIn post already went out ${hours}h ago — pacing is roughly one per day.\n\nPost this one anyway?`
        )) return;
      }
    }
    act(post.id, "approve");
  };

  const connectHref = "/api/linkedin/oauth/start";
  const expiryDate = posting?.expiresAt
    ? new Date(posting.expiresAt).toLocaleDateString("en-US", { month: "short", day: "numeric", year: "numeric" })
    : null;
  const statusBadge = (s) =>
    s === "approved" ? <Badge variant="success">Approved</Badge>
    : s === "published" ? <Badge variant="info">Published</Badge>
    : s === "rejected" ? <Badge variant="neutral">Rejected</Badge>
    : s === "failed" ? <Badge variant="error">Failed</Badge>
    : <Badge variant="warning">Pending</Badge>;

  return (
    <Card>
      <SectionTitle
        action={
          <div style={{ display: "flex", gap: 8, alignItems: "center", flexWrap: "wrap", justifyContent: "flex-end" }}>
            {/* Honest posting status: queued ≠ will post. Member connection
                (migration 028) — warns 14 days before the 60-day token dies. */}
            <Badge variant={
              loading || !posting ? "neutral"
              : posting.connected ? (posting.expiresSoon ? "warning" : "success")
              : posting.needsReconnect ? "error"
              : "neutral"
            }>
              {loading ? "Loading…"
                : !posting ? "Posting: unknown"
                : posting.connected
                  ? `Posting: connected as ${posting.name || "LinkedIn member"} · expires ${expiryDate}${posting.expiresSoon ? ` — ${posting.daysLeft}d left, reconnect soon` : ""}`
                : posting.needsReconnect
                  ? `Posting: connection ${posting.status || "expired"} — reconnect`
                : "Posting: not connected"}
            </Badge>
            {posting && posting.connected && !posting.postingEnabled && (
              <Badge variant="neutral">Dry-run — posting disabled</Badge>
            )}
            {posting && posting.configured !== false && (
              <SmallButton onClick={() => { window.location.href = connectHref; }}>
                {posting.connected || posting.needsReconnect ? "Reconnect LinkedIn" : "Connect LinkedIn"}
              </SmallButton>
            )}
            <Badge variant="info">{posts.filter(p => p.status === "pending" || p.status === "approved").length} queued</Badge>
          </div>
        }
      >Social Queue</SectionTitle>
      {msg && <div style={{ fontSize: 12, color: msgTone === "info" ? C.textMuted : C.error, marginBottom: 8 }}>{msg}</div>}
      {posts.length === 0 && (
        <div style={{ fontSize: 13, color: C.textMuted, padding: "16px 0", textAlign: "center" }}>
          No posts queued. Use “LinkedIn post” on a published post in the Blog Queue.
        </div>
      )}
      <div style={{ display: "grid", gap: 8 }}>
        {posts.map((post, i) => (
          <div key={post.id} style={{
            display: "flex", gap: 10, alignItems: "flex-start",
            padding: "10px 0",
            borderBottom: i < posts.length - 1 ? `1px solid ${C.border}` : "none",
            opacity: post.status === "rejected" ? 0.55 : 1,
          }}>
            <PlatformIcon platform={post.platform} />
            <div style={{ flex: 1, minWidth: 0 }}>
              {editId === post.id ? (
                <div>
                  <textarea
                    value={editText}
                    onChange={e => setEditText(e.target.value)}
                    rows={5}
                    style={{
                      width: "100%", boxSizing: "border-box", fontSize: 13,
                      fontFamily: "'Roboto', sans-serif", color: C.textPrimary,
                      border: `1px solid ${C.border}`, borderRadius: 4, padding: 8,
                    }}
                  />
                  <div style={{ display: "flex", gap: 8, marginTop: 6 }}>
                    <SmallButton variant="primary" disabled={busyId === post.id}
                      onClick={() => act(post.id, "edit", editText)}>Save</SmallButton>
                    <SmallButton onClick={() => setEditId(null)}>Cancel</SmallButton>
                    {(post.status === "approved" || post.status === "failed") && (
                      <span style={{ fontSize: 11, color: C.textMuted, alignSelf: "center" }}>
                        Saving an edit sends it back to Pending for re-approval.
                      </span>
                    )}
                  </div>
                </div>
              ) : (
                <div style={{ fontSize: 14, color: C.textPrimary, lineHeight: 1.4, whiteSpace: "pre-wrap", wordBreak: "break-word" }}>
                  {post.content}
                </div>
              )}
              <div style={{ fontSize: 12, color: C.textMuted, marginTop: 4 }}>
                /blog/{post.post_slug}
                {post.scheduled_for ? ` · earliest ${new Date(post.scheduled_for).toLocaleDateString("en-US", { month: "short", day: "numeric" })}` : ""}
                {post.published_at ? ` · posted ${new Date(post.published_at).toLocaleDateString("en-US", { month: "short", day: "numeric" })}` : ""}
              </div>
              {post.status === "failed" && post.post_error && (
                <div style={{ fontSize: 12, color: C.error, marginTop: 4, wordBreak: "break-word" }}>
                  LinkedIn error: {post.post_error}
                </div>
              )}
              {post.status === "published" && (
                <div style={{ fontSize: 12, color: C.textMuted, marginTop: 4 }}>
                  {post.permalink && (
                    <>
                      <a href={post.permalink} target="_blank" rel="noopener noreferrer"
                        style={{ color: C.blue, textDecoration: "none" }}>View on LinkedIn ↗</a>
                      {" · "}
                    </>
                  )}
                  Reshare to company page: open the post on LinkedIn and Repost it from the
                  DealerAddendums page (manual for now — no organization scope).
                </div>
              )}
              {dryRuns[post.id] && (
                <div style={{ marginTop: 6 }}>
                  <div style={{ fontSize: 11, fontWeight: 700, color: C.textMuted, marginBottom: 2 }}>
                    DRY RUN — {dryRuns[post.id].endpoint} (nothing sent)
                  </div>
                  <pre style={{
                    margin: 0, padding: 8, fontSize: 11, lineHeight: 1.45,
                    background: C.bgSubtle, border: `1px solid ${C.border}`, borderRadius: 4,
                    whiteSpace: "pre-wrap", wordBreak: "break-word", maxHeight: 260, overflow: "auto",
                  }}>{JSON.stringify(dryRuns[post.id].payload, null, 2)}</pre>
                </div>
              )}
            </div>
            <div style={{ display: "flex", flexDirection: "column", gap: 6, alignItems: "flex-end", flexShrink: 0 }}>
              {statusBadge(post.status)}
              {editId !== post.id && (post.status === "pending" || post.status === "approved" || post.status === "failed") && (
                <div style={{ display: "flex", gap: 6 }}>
                  {post.status === "pending" && (
                    <SmallButton variant="primary" disabled={busyId === post.id}
                      onClick={() => approve(post)}>Approve</SmallButton>
                  )}
                  {post.status === "approved" && (post.platform || "linkedin") === "linkedin" && (
                    <SmallButton variant="primary" disabled={busyId === post.id}
                      onClick={() => approve(post)}>Post to LinkedIn</SmallButton>
                  )}
                  {post.status === "failed" && (
                    <SmallButton variant="primary" disabled={busyId === post.id}
                      onClick={() => approve(post)}>Retry post</SmallButton>
                  )}
                  <SmallButton onClick={() => { setEditId(post.id); setEditText(post.content); }}>Edit</SmallButton>
                  <SmallButton variant="danger" disabled={busyId === post.id}
                    onClick={() => act(post.id, "reject")}>Reject</SmallButton>
                </div>
              )}
            </div>
          </div>
        ))}
      </div>
    </Card>
  );
}

// ── Leads ─────────────────────────────────────────────────────────────────────
function timeAgo(iso) {
  if (!iso) return "—";
  const s = Math.floor((Date.now() - new Date(iso).getTime()) / 1000);
  if (s < 60) return "just now";
  const m = Math.floor(s / 60); if (m < 60) return `${m}m ago`;
  const h = Math.floor(m / 60); if (h < 24) return `${h}h ago`;
  const d = Math.floor(h / 24); if (d < 30) return `${d}d ago`;
  return new Date(iso).toLocaleDateString("en-US", { month: "short", day: "numeric" });
}

function enrichmentText(e) {
  if (!e || typeof e !== "object") return "—";
  const parts = [e.estimatedSize, e.likelyType, e.priority].filter(Boolean);
  return parts.length ? parts.join(" · ") : "—";
}

function LeadsPanel() {
  const [rows, setRows] = useState(null);
  const [total, setTotal] = useState(null);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState(null);
  const [exporting, setExporting] = useState(false);

  useEffect(() => {
    fetch("/api/leads-list")
      .then(async r => {
        if (!r.ok) throw new Error(r.status === 401 ? "admin login required" : `HTTP ${r.status}`);
        return r.json();
      })
      .then(d => { setRows(d.leads || []); setTotal(d.total ?? (d.leads || []).length); setLoading(false); })
      .catch(e => { setError(e.message); setRows([]); setLoading(false); });
  }, []);

  const exportCSV = async () => {
    setExporting(true);
    try {
      const res = await fetch("/api/leads-export");
      if (!res.ok) throw new Error("Export failed");
      const blob = await res.blob();
      const url = URL.createObjectURL(blob);
      const a = document.createElement("a");
      a.href = url;
      a.download = `da-leads-${new Date().toISOString().slice(0, 10)}.csv`;
      a.click();
      URL.revokeObjectURL(url);
    } catch (e) {
      alert(`Export failed — ${e.message}`);
    }
    setExporting(false);
  };

  const displayLeads = rows || [];

  return (
    <Card>
      <SectionTitle
        action={
          <div style={{ display: "flex", gap: 8, alignItems: "center" }}>
            <Badge variant={total !== null ? "success" : "neutral"}>
              {loading ? "…" : total !== null ? `${total} total` : "unavailable"}
            </Badge>
            <SmallButton variant="secondary" onClick={exportCSV} disabled={exporting}>
              {exporting ? "Exporting…" : "Export CSV"}
            </SmallButton>
          </div>
        }
      >Recent Leads</SectionTitle>

      {/* Table header */}
      <div style={{
        display: "grid", gridTemplateColumns: "2fr 2fr 1fr 1fr 3fr",
        background: C.bgSubtle, borderBottom: `1px solid ${C.border}`,
        padding: "6px 8px",
      }}>
        {["Name", "Dealership", "Source", "Time", "AI Enrichment"].map(h => (
          <div key={h} style={{ fontSize: 12, fontWeight: 500, color: C.textMuted, textTransform: "uppercase" }}>
            {h}
          </div>
        ))}
      </div>

      {(loading || error || displayLeads.length === 0) && (
        <div style={{ fontSize: 13, color: error ? C.error : C.textMuted, padding: "16px 8px", textAlign: "center" }}>
          {loading ? "Loading…" : error ? `Could not load leads — ${error}` : "No leads captured yet."}
        </div>
      )}
      {displayLeads.map((lead, i) => (
        <div key={lead.id || i} style={{
          display: "grid", gridTemplateColumns: "2fr 2fr 1fr 1fr 3fr",
          padding: "10px 8px",
          borderBottom: `1px solid ${C.border}`,
          background: i % 2 === 1 ? C.bgSubtle : C.bgSurface,
          alignItems: "center",
        }}>
          <div style={{ fontSize: 14, fontWeight: 500, color: C.textPrimary }}>{lead.name || "—"}</div>
          <div style={{ fontSize: 14, color: C.textSecondary }}>{lead.dealership || "—"}</div>
          <div>{lead.source ? <Badge variant="info">{lead.source}</Badge> : <span style={{ fontSize: 12, color: C.textMuted }}>—</span>}</div>
          <div style={{ fontSize: 12, color: C.textMuted }}>{timeAgo(lead.created_at)}</div>
          <div style={{ fontSize: 12, color: C.textMuted, fontStyle: "italic" }}>{enrichmentText(lead.ai_enrichment)}</div>
        </div>
      ))}
    </Card>
  );
}

// ── Google integration (Phase 1 — read-only) ─────────────────────────────────
// Connect / Analytics / Ads / SEO / Approvals. Every panel degrades to a clean
// "not connected" state: the credentials arrive on Google's schedule (the Ads
// developer token especially), so a missing one must never look like a bug.

const RANGES = [
  { days: 7,  label: "7 days"  },
  { days: 30, label: "30 days" },
  { days: 90, label: "90 days" },
];

const DateRange = ({ days, onChange, onRefresh, refreshing }) => (
  <div style={{ display: "flex", gap: 6, alignItems: "center" }}>
    {RANGES.map(r => (
      <button key={r.days} onClick={() => onChange(r.days)} style={{
        height: 28, padding: "0 10px", fontSize: 12,
        background: days === r.days ? C.blue : C.bgSurface,
        color: days === r.days ? "#fff" : C.textPrimary,
        border: `1px solid ${days === r.days ? C.blue : C.border}`,
        borderRadius: 4, cursor: "pointer", fontFamily: "Roboto, sans-serif",
      }}>{r.label}</button>
    ))}
    {onRefresh && (
      <SmallButton onClick={onRefresh} disabled={refreshing}>
        {refreshing ? "Refreshing…" : "Refresh"}
      </SmallButton>
    )}
  </div>
);

// Shared empty state. `missing` lists the env vars that would light this up —
// far more actionable than a generic "not connected".
const NotConnected = ({ title, reason, missing, note }) => (
  <div style={{
    border: `1px dashed ${C.borderStrong}`, borderRadius: 6,
    padding: 20, background: C.bgSubtle,
  }}>
    <div style={{ fontSize: 14, fontWeight: 600, color: C.textPrimary, marginBottom: 6 }}>
      {title}
    </div>
    <div style={{ fontSize: 13, color: C.textSecondary, marginBottom: missing?.length ? 10 : 0 }}>
      {reason}
    </div>
    {missing?.length > 0 && (
      <div style={{ fontSize: 12, color: C.textMuted, fontFamily: "monospace" }}>
        Missing: {missing.join(", ")}
      </div>
    )}
    {note && (
      <div style={{ fontSize: 12, color: C.textMuted, marginTop: 10 }}>{note}</div>
    )}
  </div>
);

const fmtInt   = (n) => (n ?? 0).toLocaleString();
const fmtMoney = (n) => `$${(n ?? 0).toLocaleString(undefined, { minimumFractionDigits: 2, maximumFractionDigits: 2 })}`;
const fmtPct   = (n) => `${((n ?? 0) * 100).toFixed(2)}%`;
const fmtPos   = (n) => (n ?? 0).toFixed(1);

// Small stat used across the three Google panels.
const Stat = ({ label, value, sub, color }) => (
  <Card style={{ padding: 16 }}>
    <div style={{ fontSize: 12, fontWeight: 500, color: C.textMuted, textTransform: "uppercase", marginBottom: 8 }}>
      {label}
    </div>
    <div style={{ fontSize: 28, fontWeight: 600, color: C.textPrimary, lineHeight: 1 }}>{value}</div>
    {sub && <div style={{ fontSize: 12, color: color || C.textMuted, marginTop: 6 }}>{sub}</div>}
  </Card>
);

// Shared fetch hook for the three report panels — same loading/error/range
// behaviour in one place so the panels differ only in how they render.
function useGoogleReport(path, days, extra = "") {
  const [state, setState] = useState({ loading: true, data: null, error: null });
  const [refreshing, setRefreshing] = useState(false);

  const load = (force = false) => {
    if (force) setRefreshing(true); else setState(s => ({ ...s, loading: true }));
    fetch(`${path}?days=${days}${extra}${force ? "&refresh=1" : ""}`)
      .then(r => r.json())
      .then(d => setState({ loading: false, data: d, error: d.error || null }))
      .catch(() => setState({ loading: false, data: null, error: "Request failed" }))
      .finally(() => setRefreshing(false));
  };

  // `extra` is in the dependency list so switching Ads account refetches.
  useEffect(() => { load(false); /* eslint-disable-next-line */ }, [path, days, extra]);
  return { ...state, refreshing, refresh: () => load(true) };
}

// Sends the operator to Google to re-consent. prompt=consent is always on
// server-side, so this both repairs a dead grant and widens a narrow one.
const ReconnectLink = ({ label = "Reconnect Google" }) => (
  <a href="/api/google/oauth/start" style={{
    display: "inline-block", height: 32, lineHeight: "32px", padding: "0 14px",
    background: C.blue, color: "#fff", border: `1px solid ${C.blue}`,
    borderRadius: 4, fontSize: 13, fontWeight: 500, textDecoration: "none",
    fontFamily: "Roboto, sans-serif",
  }}>{label}</a>
);

// ── Connect Google ────────────────────────────────────────────────────────────
function GoogleConnectPanel({ onStatus }) {
  const [status, setStatus] = useState(null);
  const [busy, setBusy] = useState(false);

  const load = () => fetch("/api/google/status")
    .then(r => r.json())
    .then(d => { setStatus(d); onStatus?.(d); })
    .catch(() => setStatus({ error: "Could not read connection status" }));

  useEffect(() => { load(); /* eslint-disable-next-line */ }, []);

  const disconnect = async () => {
    if (!confirm("Disconnect Google? Reporting stops until you reconnect.")) return;
    setBusy(true);
    await fetch("/api/google/disconnect", { method: "POST" }).catch(() => {});
    setBusy(false);
    load();
  };

  const conn = status?.connection;
  const configured = conn?.configured;
  const connected = conn?.connected;

  return (
    <Card>
      <SectionTitle action={
        connected
          ? <SmallButton onClick={disconnect} variant="danger" disabled={busy}>Disconnect</SmallButton>
          : null
      }>
        Google Connection
      </SectionTitle>

      {!status && <div style={{ fontSize: 13, color: C.textMuted }}>Checking…</div>}

      {status && !configured && (
        <NotConnected
          title="Google OAuth is not configured yet"
          reason="Add the OAuth client credentials to the environment on the box, then restart the app to enable the Connect button."
          missing={status.surfaces ? undefined : undefined}
          note="Client ID and secret come from Google Cloud → APIs & Services → Credentials."
        />
      )}

      {status && configured && !connected && (
        <div>
          {conn?.needsReconnect ? (
            <div style={{
              border: `1px solid ${C.warning}`, background: "#fff8ec",
              borderRadius: 4, padding: "10px 12px", marginBottom: 14,
            }}>
              <div style={{ fontSize: 13, fontWeight: 600, color: C.textPrimary, marginBottom: 4 }}>
                Google connection expired — reconnect
              </div>
              <div style={{ fontSize: 12, color: C.textSecondary }}>
                Google rejected the stored refresh token. While the OAuth app is in
                <strong> Testing</strong> publishing status Google expires refresh tokens after
                7 days, so expect this about weekly until the app is published to Production.
                Reconnecting takes one click and no data is lost.
              </div>
            </div>
          ) : (
            <p style={{ fontSize: 13, color: C.textSecondary, margin: "0 0 14px" }}>
              One-time authorization. Grants read access to Google Ads, Analytics (GA4),
              Search Console, Business Profile and the Indexing API for this account. The
              refresh token is stored encrypted on the server and never reaches the browser.
            </p>
          )}
          <a href="/api/google/oauth/start" style={{
            display: "inline-block", height: 36, lineHeight: "36px", padding: "0 16px",
            background: C.blue, color: "#fff", border: `1px solid ${C.blue}`,
            borderRadius: 4, fontSize: 14, fontWeight: 500, textDecoration: "none",
            fontFamily: "Roboto, sans-serif",
          }}>{conn?.needsReconnect ? "Reconnect Google" : "Connect Google"}</a>
          {conn?.lastError && !conn?.needsReconnect && (
            <div style={{ fontSize: 12, color: C.error, marginTop: 10 }}>
              Last error: {conn.lastError}
            </div>
          )}
        </div>
      )}

      {status && connected && (
        <div style={{ display: "grid", gap: 10 }}>
          <div style={{ display: "flex", alignItems: "center", gap: 10 }}>
            <Badge variant="success">Connected</Badge>
            <span style={{ fontSize: 14, color: C.textPrimary }}>
              {conn.accountEmail || "Google account"}
            </span>
          </div>
          <div style={{ fontSize: 12, color: C.textMuted }}>
            Connected {conn.connectedAt ? new Date(conn.connectedAt).toLocaleString() : "—"}
            {" · "}last token refresh {conn.lastRefreshAt ? new Date(conn.lastRefreshAt).toLocaleString() : "not yet"}
          </div>
          <div style={{ fontSize: 12, color: C.textMuted, fontFamily: "monospace", wordBreak: "break-all" }}>
            {(conn.scopes || []).map(s => s.replace("https://www.googleapis.com/auth/", "")).join(" · ")}
          </div>

          {/* Per-surface readiness is now driven by the SCOPES this grant
              actually holds, not by env vars. A grant made before the consent
              screen was widened keeps its old, narrower scope set — adding
              scopes to the request does not retroactively widen it — so the
              only fix is a re-consent. */}
          <div style={{ display: "flex", gap: 8, marginTop: 4, flexWrap: "wrap" }}>
            {[
              ["Analytics (GA4)",  status.surfaces?.ga4?.scopeGranted && status.surfaces?.ga4?.configured],
              ["Search Console",   status.surfaces?.gsc?.scopeGranted],
              ["Google Ads",       status.surfaces?.ads?.scopeGranted],
              ["Business Profile", status.surfaces?.gbp?.scopeGranted],
              ["Indexing",         status.surfaces?.indexing?.scopeGranted],
            ].map(([label, ok]) => (
              <Badge key={label} variant={ok ? "success" : "warning"}>
                {label}: {ok ? "ready" : "not granted"}
              </Badge>
            ))}
          </div>

          {conn.needsScopeUpgrade && (
            <div style={{
              border: `1px solid ${C.warning}`, background: "#fff8ec",
              borderRadius: 4, padding: "10px 12px", marginTop: 4,
            }}>
              <div style={{ fontSize: 13, fontWeight: 600, color: C.textPrimary, marginBottom: 4 }}>
                New permissions available — reconnect to grant them
              </div>
              <div style={{ fontSize: 12, color: C.textSecondary, marginBottom: 8 }}>
                This connection was authorized before the consent screen gained these scopes,
                and Google does not widen an existing grant retroactively. Reporting that already
                works keeps working either way; reconnecting takes one click and the stored token
                is never discarded.
              </div>
              <div style={{
                fontSize: 12, color: C.textMuted, fontFamily: "monospace",
                wordBreak: "break-all", marginBottom: 10,
              }}>
                {(conn.missingScopes || [])
                  .map(x => x.replace("https://www.googleapis.com/auth/", ""))
                  .join(" · ")}
              </div>
              <ReconnectLink label="Reconnect to grant new permissions" />
            </div>
          )}
        </div>
      )}
    </Card>
  );
}

// ── Analytics (GA4) ───────────────────────────────────────────────────────────
function AnalyticsPanel() {
  const [days, setDays] = useState(30);
  const { loading, data, refreshing, refresh } = useGoogleReport("/api/google/analytics", days);
  const d = data?.data;

  return (
    <div style={{ display: "grid", gap: 20 }}>
      <Card>
        <SectionTitle action={<DateRange days={days} onChange={setDays} onRefresh={refresh} refreshing={refreshing} />}>
          Google Analytics 4
        </SectionTitle>

        {loading && <div style={{ fontSize: 13, color: C.textMuted }}>Loading…</div>}

        {!loading && data && !data.connected && (
          <NotConnected
            title="Analytics not connected"
            reason={data.reason === "not-connected"
              ? "Connect Google on the Overview tab to enable GA4 reporting."
              : "GA4 is connected but no property is configured."}
            missing={data.missing}
          />
        )}

        {!loading && data?.error && data.connected && (
          <div style={{ fontSize: 13, color: C.error }}>GA4 error — {data.error}</div>
        )}

        {!loading && d && (
          <>
            <div style={{ display: "grid", gridTemplateColumns: "repeat(4, 1fr)", gap: 16, marginBottom: 20 }}>
              <Stat label="Sessions" value={fmtInt(d.sessions)} />
              <Stat label="Users" value={fmtInt(d.totalUsers)}
                    sub={`${fmtInt(d.newUsers)} new · ${fmtInt(d.returningUsers)} returning`} />
              <Stat label="Engagement Rate" value={fmtPct(d.engagementRate)}
                    sub={`${fmtInt(d.engagedSessions)} engaged sessions`} />
              <Stat label="Conversions" value={fmtInt(d.conversions)}
                    sub="GA4 conversion events" color={C.success} />
            </div>

            <div style={{ display: "grid", gridTemplateColumns: "1fr 1fr", gap: 20 }}>
              <div>
                <div style={{ fontSize: 13, fontWeight: 600, color: C.textPrimary, marginBottom: 10 }}>
                  Top channels
                </div>
                {(d.channels || []).length === 0 && (
                  <div style={{ fontSize: 13, color: C.textMuted }}>No channel data in range.</div>
                )}
                {(d.channels || []).map((c, i) => (
                  <div key={i} style={{ marginBottom: 10 }}>
                    <div style={{ display: "flex", justifyContent: "space-between", marginBottom: 4 }}>
                      <span style={{ fontSize: 13, color: C.textPrimary }}>{c.channel}</span>
                      <span style={{ fontSize: 13, color: C.textSecondary }}>{fmtInt(c.sessions)}</span>
                    </div>
                    <MiniBar pct={d.sessions > 0 ? (c.sessions / d.sessions) * 100 : 0} />
                  </div>
                ))}
              </div>
              <div>
                <div style={{ fontSize: 13, fontWeight: 600, color: C.textPrimary, marginBottom: 10 }}>
                  Top sources
                </div>
                {(d.sources || []).map((s, i) => (
                  <div key={i} style={{
                    display: "flex", justifyContent: "space-between",
                    padding: "6px 0", borderBottom: `1px solid ${C.border}`, fontSize: 13,
                  }}>
                    <span style={{ color: C.textPrimary }}>{s.source}</span>
                    <span style={{ color: C.textSecondary }}>{fmtInt(s.sessions)}</span>
                  </div>
                ))}
              </div>
            </div>
          </>
        )}
      </Card>

      {d && <FunnelPanel ga4={d} />}
    </div>
  );
}

// ── Ads (read-only) ───────────────────────────────────────────────────────────
// Accounts are discovered from Google (customers:listAccessibleCustomers), not
// configured — so a new account appears here without an env change. Manager
// (MCC) accounts are listed with their child accounts indented beneath them;
// only a child actually spends, so managers are not selectable.
function AdsAccountList({ accounts, selected, onSelect }) {
  if (!accounts?.length) return null;
  // Children sit under their manager; directly-reached accounts stand alone.
  const managers = accounts.filter(a => a.manager);
  const childrenOf = (id) => accounts.filter(a => a.viaManager === id);
  const standalone = accounts.filter(a => !a.manager && !a.viaManager);

  const Row = ({ a, indent }) => {
    const isSel = a.id === selected;
    return (
      <button
        onClick={() => onSelect(a.id)}
        title={`Customer ID ${a.id}`}
        style={{
          display: "flex", alignItems: "center", gap: 10, width: "100%",
          textAlign: "left", padding: "8px 10px", paddingLeft: 10 + indent * 18,
          background: isSel ? "#e8f1fb" : C.bgSurface,
          border: `1px solid ${isSel ? C.blue : C.border}`,
          borderRadius: 4, cursor: "pointer", fontFamily: "Roboto, sans-serif",
          fontSize: 13, color: C.textPrimary,
        }}
      >
        <span style={{ fontWeight: isSel ? 600 : 400, flex: 1 }}>{a.name}</span>
        <span style={{ fontSize: 11, color: C.textMuted, fontFamily: "monospace" }}>{a.id}</span>
        {a.testAccount && <Badge variant="warning">test</Badge>}
        {a.status && a.status !== "ENABLED" && <Badge variant="neutral">{a.status}</Badge>}
      </button>
    );
  };

  return (
    <div style={{ display: "grid", gap: 6 }}>
      {managers.map(m => (
        <div key={m.id} style={{ display: "grid", gap: 6 }}>
          <div style={{
            display: "flex", alignItems: "center", gap: 8, padding: "6px 10px",
            fontSize: 12, color: C.textMuted, textTransform: "uppercase", fontWeight: 500,
          }}>
            <span>{m.name}</span>
            <Badge variant="neutral">manager</Badge>
            <span style={{ fontFamily: "monospace", textTransform: "none" }}>{m.id}</span>
          </div>
          {childrenOf(m.id).length === 0 && (
            <div style={{ fontSize: 12, color: C.textMuted, paddingLeft: 28 }}>
              No child accounts visible to this connection.
            </div>
          )}
          {childrenOf(m.id).map(c => <Row key={c.id} a={c} indent={1} />)}
        </div>
      ))}
      {standalone.map(a => <Row key={a.id} a={a} indent={0} />)}
    </div>
  );
}

function AdsPanel() {
  const [days, setDays] = useState(30);
  const [customerId, setCustomerId] = useState("");
  const extra = customerId ? `&customerId=${encodeURIComponent(customerId)}` : "";
  const { loading, data, refreshing, refresh } = useGoogleReport("/api/google/ads", days, extra);
  const d = data?.data;
  // The server picks a default account on the first load; adopt it so the list
  // highlights the row actually being reported on.
  const selected = customerId || data?.customerId || "";

  const th = { padding: "0 8px 8px 0", fontWeight: 500, whiteSpace: "nowrap" };
  const td = { padding: "8px 8px 8px 0" };

  return (
    <div style={{ display: "grid", gap: 20 }}>
      <Card>
        <SectionTitle action={<DateRange days={days} onChange={setDays} onRefresh={refresh} refreshing={refreshing} />}>
          Google Ads <span style={{ fontSize: 12, fontWeight: 400, color: C.textMuted }}>· read-only</span>
        </SectionTitle>

        {loading && <div style={{ fontSize: 13, color: C.textMuted }}>Loading…</div>}

        {!loading && data && !data.connected && data.reason === "missing-scope" && (
          <div>
            <NotConnected
              title="This Google connection cannot read Ads yet"
              reason={data.detail || "The stored authorization does not include the Google Ads (adwords) scope."}
              note="Reconnecting re-runs consent with the full scope set. Nothing is lost — the existing token stays in place until Google returns a new one."
            />
            <div style={{ marginTop: 12 }}><ReconnectLink label="Reconnect to grant new permissions" /></div>
          </div>
        )}

        {!loading && data && !data.connected && data.apiNotEnabled && (
          <NotConnected
            title="Google Ads API is not enabled for this Cloud project"
            reason={
              "Google answered with an error page rather than data. Enable it in Google Cloud → " +
              "APIs & Services → Enable APIs (project DA Google Ads, 843950734394), then hit Refresh. " +
              "Analytics and Search Console are unaffected."
            }
            note={data.detail}
          />
        )}

        {!loading && data && !data.connected && data.reason === "permission" && (
          <NotConnected
            title="Google refused access to that Ads account"
            reason={data.detail || "The signed-in Google account does not have access to this customer."}
            note={
              (data.requestId ? `Google request id: ${data.requestId}. ` : "") +
              "If the account is reached through a manager (MCC), that manager must be accessible to this Google user."
            }
          />
        )}

        {!loading && data && !data.connected
          && !["missing-scope", "permission"].includes(data.reason)
          && !data.apiNotEnabled && (
          <div>
            <NotConnected
              title={data.needsReconnect ? "Google connection expired" : "Google Ads not connected"}
              reason={data.needsReconnect
                ? "Google rejected the stored refresh token. Reconnecting takes one click and no data is lost."
                : "Connect Google on the Overview tab to enable Ads reporting."}
              note={data.detail}
            />
            {data.needsReconnect && <div style={{ marginTop: 12 }}><ReconnectLink /></div>}
          </div>
        )}

        {!loading && data?.error && data.connected && (
          <div style={{ fontSize: 13, color: C.error }}>Google Ads error — {data.error}</div>
        )}

        {!loading && data?.needsAccountChoice && (
          <div style={{ fontSize: 13, color: C.textSecondary, marginBottom: 12 }}>
            Choose an account to report on.
          </div>
        )}

        {!loading && data?.accounts?.length > 0 && (
          <div style={{ marginTop: d || data.needsAccountChoice ? 16 : 0 }}>
            <div style={{ fontSize: 12, fontWeight: 500, color: C.textMuted, textTransform: "uppercase", marginBottom: 8 }}>
              Accounts
            </div>
            <AdsAccountList accounts={data.accounts} selected={selected} onSelect={setCustomerId} />
            {data.problems?.length > 0 && (
              <div style={{ fontSize: 12, color: C.warning, marginTop: 10 }}>
                {data.problems.map(p => `${p.id}: ${p.error}`).join(" · ")}
              </div>
            )}
          </div>
        )}
      </Card>

      {!loading && d && (
        <Card>
          <SectionTitle>
            {data.customerName || "Campaigns"}
            <span style={{ fontSize: 12, fontWeight: 400, color: C.textMuted }}>
              {" · "}{data.range?.startDate} → {data.range?.endDate}
            </span>
          </SectionTitle>

          <div style={{ display: "grid", gridTemplateColumns: "repeat(6, 1fr)", gap: 16, marginBottom: 20 }}>
            <Stat label="Impressions" value={fmtInt(d.totals.impressions)} />
            <Stat label="Clicks" value={fmtInt(d.totals.clicks)} />
            <Stat label="CTR" value={fmtPct(d.totals.ctr)} />
            <Stat label="Avg CPC" value={d.totals.clicks > 0 ? fmtMoney(d.totals.averageCpc) : "—"} />
            <Stat label="Cost" value={fmtMoney(d.totals.cost)} />
            <Stat label="Conversions" value={fmtInt(d.totals.conversions)} color={C.success} />
          </div>

          {d.rows.length === 0 ? (
            <div style={{ fontSize: 13, color: C.textMuted }}>
              No campaign activity in this range.
            </div>
          ) : (
            <div style={{ overflowX: "auto" }}>
              <table style={{ width: "100%", borderCollapse: "collapse", fontSize: 13 }}>
                <thead>
                  <tr style={{ textAlign: "left", color: C.textMuted }}>
                    {["Campaign", "Status", "Impr.", "Clicks", "CTR", "Avg CPC", "Cost", "Conv."].map(h => (
                      <th key={h} style={th}>{h}</th>
                    ))}
                  </tr>
                </thead>
                <tbody>
                  {d.rows.map(c => (
                    <tr key={c.id} style={{ borderTop: `1px solid ${C.border}` }}>
                      <td style={{ ...td, color: C.textPrimary }}>
                        {c.name}
                        {c.channel && (
                          <span style={{ fontSize: 11, color: C.textMuted }}>{" · "}{c.channel}</span>
                        )}
                      </td>
                      <td style={td}>
                        <Badge variant={c.status === "ENABLED" ? "success" : "neutral"}>{c.status}</Badge>
                      </td>
                      <td style={td}>{fmtInt(c.impressions)}</td>
                      <td style={td}>{fmtInt(c.clicks)}</td>
                      <td style={td}>{fmtPct(c.ctr)}</td>
                      <td style={{ ...td, whiteSpace: "nowrap" }}>{c.clicks > 0 ? fmtMoney(c.averageCpc) : "—"}</td>
                      <td style={{ ...td, whiteSpace: "nowrap" }}>{fmtMoney(c.cost)}</td>
                      <td style={td}>{fmtInt(c.conversions)}</td>
                    </tr>
                  ))}
                </tbody>
                <tfoot>
                  <tr style={{ borderTop: `2px solid ${C.borderStrong}`, fontWeight: 600 }}>
                    <td style={{ ...td, color: C.textPrimary }}>Total</td>
                    <td style={td} />
                    <td style={td}>{fmtInt(d.totals.impressions)}</td>
                    <td style={td}>{fmtInt(d.totals.clicks)}</td>
                    <td style={td}>{fmtPct(d.totals.ctr)}</td>
                    <td style={{ ...td, whiteSpace: "nowrap" }}>
                      {d.totals.clicks > 0 ? fmtMoney(d.totals.averageCpc) : "—"}
                    </td>
                    <td style={{ ...td, whiteSpace: "nowrap" }}>{fmtMoney(d.totals.cost)}</td>
                    <td style={td}>{fmtInt(d.totals.conversions)}</td>
                  </tr>
                </tfoot>
              </table>
            </div>
          )}
          {data.fromCache && (
            <div style={{ fontSize: 11, color: C.textMuted, marginTop: 10 }}>
              Cached {new Date(data.cachedAt).toLocaleTimeString()} — Refresh re-queries Google.
            </div>
          )}
        </Card>
      )}

      {/* Phase 2. Both are scoped to whichever account is selected above. */}
      {selected && (
        <DeepAdsAnalysis customerId={selected} customerName={data?.customerName} />
      )}
      {selected && <AdsChangesPanel customerId={selected} />}

      {/* Channel experiments are deliberately outside the `selected` gate:
          the first one is a ChatGPT Ads pilot, which has no Google account. */}
      <ChannelExperimentsPanel />
    </div>
  );
}

// ── Deep Ads Analysis + Changes (Phase 2) ────────────────────────────────────
// Claude audits one Ads account and proposes concrete mutations. Nothing here
// can change an account: proposals land in the Approvals queue, and only the
// Apply step there talks to Google.

const PROPOSAL_LABEL = {
  negative_keyword: "Negative keyword",
  new_keyword: "New keyword",
  new_ad: "New ad",
  updated_ad: "Replace ad",
  pause_ad: "Pause ad",
  enable_ad: "Enable ad",
  google_recommendation: "Google recommendation",
};

const VERDICT_VARIANT = { implement: "success", reject: "error", defer: "warning" };

// Side-by-side old/new for an ad rewrite. A list of headlines is unreadable as
// a blob; what matters is which lines changed.
function AdDiff({ before, after }) {
  const col = (title, data, tint) => (
    <div style={{ flex: 1, minWidth: 240 }}>
      <div style={{
        fontSize: 11, fontWeight: 600, color: C.textMuted,
        textTransform: "uppercase", marginBottom: 6,
      }}>{title}</div>
      {!data ? (
        <div style={{ fontSize: 12, color: C.textMuted, fontStyle: "italic" }}>
          (new ad — nothing replaced)
        </div>
      ) : (
        <div style={{
          border: `1px solid ${C.border}`, borderLeft: `3px solid ${tint}`,
          borderRadius: 4, padding: 10, background: C.bgSubtle,
        }}>
          {(data.headlines || []).map((h, i) => (
            <div key={i} style={{ fontSize: 12, color: C.textPrimary, marginBottom: 3 }}>
              {h}
              <span style={{ color: C.textMuted, marginLeft: 6 }}>({Array.from(h).length})</span>
            </div>
          ))}
          {(data.descriptions || []).map((d, i) => (
            <div key={`d${i}`} style={{ fontSize: 12, color: C.textSecondary, marginTop: 6 }}>
              {d}
              <span style={{ color: C.textMuted, marginLeft: 6 }}>({Array.from(d).length})</span>
            </div>
          ))}
          {data.adStrength && (
            <div style={{ marginTop: 8 }}><Badge variant="neutral">Ad strength: {data.adStrength}</Badge></div>
          )}
          {data.impressions != null && (
            <div style={{ fontSize: 11, color: C.textMuted, marginTop: 8 }}>
              {fmtInt(data.impressions)} impr · {fmtInt(data.clicks)} clicks · {fmtMoney(data.cost)}
            </div>
          )}
        </div>
      )}
    </div>
  );
  return (
    <div style={{ display: "flex", gap: 14, flexWrap: "wrap", marginTop: 10 }}>
      {col("Current", before, C.borderStrong)}
      {col("Proposed", after, C.success)}
    </div>
  );
}

function ProposalDetail({ row }) {
  const isAd = row.type === "new_ad" || row.type === "updated_ad";
  return (
    <div style={{ marginTop: 8 }}>
      {row.evidence && (
        <div style={{ fontSize: 12, color: C.textSecondary, lineHeight: 1.6, marginBottom: 4 }}>
          <span style={{ color: C.textMuted, fontWeight: 500 }}>Evidence: </span>{row.evidence}
        </div>
      )}
      {row.expected_impact && (
        <div style={{ fontSize: 12, color: C.textSecondary, lineHeight: 1.6 }}>
          <span style={{ color: C.textMuted, fontWeight: 500 }}>Expected impact: </span>{row.expected_impact}
        </div>
      )}
      {isAd && <AdDiff before={row.before_json} after={row.after_json} />}
      {!isAd && row.after_json && (
        <pre style={{
          fontSize: 11, fontFamily: "monospace", background: C.bgSubtle,
          border: `1px solid ${C.border}`, borderRadius: 4, padding: 8,
          marginTop: 8, marginBottom: 0, whiteSpace: "pre-wrap", wordBreak: "break-word",
        }}>{JSON.stringify(row.after_json, null, 1)}</pre>
      )}
    </div>
  );
}

function DeepAdsAnalysis({ customerId, customerName }) {
  const [state, setState] = useState({ loading: true, latest: null, history: [] });
  const [running, setRunning] = useState(false);
  const [error, setError] = useState(null);
  const [runInfo, setRunInfo] = useState(null);

  const load = () => {
    if (!customerId) return;
    fetch(`/api/ads/analyses?customerId=${encodeURIComponent(customerId)}`)
      .then(r => r.json())
      .then(d => {
        if (d.migrationPending) setError(d.detail);
        setState({ loading: false, latest: d.latest || null, history: d.history || [] });
      })
      .catch(() => setState(s => ({ ...s, loading: false })));
  };
  useEffect(() => { setState({ loading: true, latest: null, history: [] }); load(); /* eslint-disable-next-line */ }, [customerId]);

  const run = async () => {
    setRunning(true); setError(null); setRunInfo(null);
    try {
      const res = await fetch(`/api/ads/deep-analysis?customerId=${encodeURIComponent(customerId)}&days=30`,
        { method: "POST" });
      const d = await res.json();
      if (!res.ok) { setError(d.error || `Run failed (HTTP ${res.status})`); return; }
      setRunInfo(d);
      load();
    } catch {
      setError("Run failed — the request did not complete");
    } finally { setRunning(false); }
  };

  const brief = state.latest?.brief;
  const auto = runInfo?.autoApply;

  return (
    <Card>
      <SectionTitle action={
        <SmallButton variant="primary" disabled={running || !customerId} onClick={run}>
          {running ? "Analyzing…" : "Run deep analysis"}
        </SmallButton>
      }>
        Deep Ads Analysis
        <span style={{ fontSize: 12, fontWeight: 400, color: C.textMuted }}>
          {" · "}{customerName || customerId || "pick an account"} · proposals go to Approvals
        </span>
      </SectionTitle>

      {running && (
        <div style={{
          border: `1px solid ${C.blueLight}`, background: "#e8f1fb", borderRadius: 4,
          padding: "10px 12px", marginBottom: 14, fontSize: 13, color: C.textSecondary,
        }}>
          Pulling ad groups, keywords, search terms, ads, Google&apos;s recommendations and the
          account change history, then sending them to Claude. Usually 1–3 minutes.
          Nothing is changed in Google by this step.
        </div>
      )}

      {error && <div style={{ fontSize: 13, color: C.error, marginBottom: 12 }}>{error}</div>}

      {auto?.active && (
        <div style={{
          border: `1px solid ${C.error}`, background: "#ffebee", borderRadius: 4,
          padding: "10px 12px", marginBottom: 14,
        }}>
          <div style={{ fontSize: 13, fontWeight: 600, color: C.textPrimary, marginBottom: 4 }}>
            Google is auto-applying its own recommendations to this account
          </div>
          <div style={{ fontSize: 12, color: C.textSecondary }}>
            {auto.count} change(s) in the last 30 days{auto.lastAt ? `, most recently ${auto.lastAt}` : ""}
            {" "}({Object.keys(auto.operations || {}).join(", ")}). Those bypass this approval queue
            entirely. Turn auto-apply off in Google Ads → Recommendations → the ⋮ menu → Auto-apply
            settings if you want every change gated here.
          </div>
        </div>
      )}

      {runInfo && (
        <div style={{
          fontSize: 12, color: C.textSecondary, background: C.bgSubtle,
          border: `1px solid ${C.border}`, borderRadius: 4, padding: "8px 10px", marginBottom: 14,
        }}>
          Queued <strong>{runInfo.proposalsQueued}</strong> proposal(s) to Approvals.
          {runInfo.proposalsNotApplyable?.length > 0 && (
            <> {runInfo.proposalsNotApplyable.length} could not be made applyable and were dropped:{" "}
              {runInfo.proposalsNotApplyable.map(r => r.reason).join("; ")}</>
          )}
          {runInfo.snapshotCounts && (
            <div style={{ marginTop: 4, color: C.textMuted }}>
              Snapshot: {runInfo.snapshotCounts.keywords} keywords · {runInfo.snapshotCounts.searchTerms} search
              terms · {runInfo.snapshotCounts.ads} ads · {runInfo.snapshotCounts.recommendations} Google
              recommendations · ~{fmtInt(runInfo.approxSnapshotTokens)} tokens
            </div>
          )}
        </div>
      )}

      {state.loading && <div style={{ fontSize: 13, color: C.textMuted }}>Loading…</div>}

      {!state.loading && !state.latest && !running && (
        <NotConnected
          title="No deep analysis yet for this account"
          reason={"Run one to have Claude read search terms, keywords, ad copy and Google's own " +
                  "recommendations together, and propose concrete changes. Every proposal lands in " +
                  "the Approvals queue — nothing reaches Google without your approval."}
        />
      )}

      {brief && (
        <div style={{ display: "grid", gap: 18 }}>
          <div style={{
            fontSize: 14, lineHeight: 1.7, color: C.textPrimary, background: C.bgSubtle,
            border: `1px solid ${C.border}`, borderRadius: 4, padding: 16,
          }}>{brief.summary}</div>

          {brief.proposals?.length > 0 && (
            <div>
              <div style={{ fontSize: 12, fontWeight: 500, color: C.textMuted, textTransform: "uppercase", marginBottom: 8 }}>
                Proposals ({brief.proposals.length}) — review and approve in the Approvals tab
              </div>
              <div style={{ display: "flex", gap: 6, flexWrap: "wrap" }}>
                {Object.entries(
                  brief.proposals.reduce((a, p) => ({ ...a, [p.type]: (a[p.type] || 0) + 1 }), {})
                ).map(([t, n]) => (
                  <Badge key={t} variant="info">{PROPOSAL_LABEL[t] || t}: {n}</Badge>
                ))}
              </div>
            </div>
          )}

          {brief.human_decisions?.length > 0 && (
            <div>
              <div style={{ fontSize: 12, fontWeight: 500, color: C.textMuted, textTransform: "uppercase", marginBottom: 8 }}>
                Needs a human decision ({brief.human_decisions.length})
              </div>
              <div style={{ fontSize: 12, color: C.textMuted, marginBottom: 10 }}>
                Budget, bidding and campaign-structure changes are deliberately not proposable —
                there is no code path to apply them.
              </div>
              <div style={{ display: "grid", gap: 10 }}>
                {brief.human_decisions.map((h, i) => (
                  <div key={i} style={{ border: `1px solid ${C.border}`, borderRadius: 4, padding: 12 }}>
                    <div style={{ display: "flex", alignItems: "center", gap: 8, marginBottom: 6 }}>
                      <Badge variant="warning">{h.area}</Badge>
                      <span style={{ fontSize: 14, fontWeight: 600, color: C.textPrimary }}>{h.title}</span>
                    </div>
                    <div style={{ fontSize: 13, color: C.textSecondary, lineHeight: 1.6 }}>{h.detail}</div>
                    {h.why_not_automated && (
                      <div style={{ fontSize: 12, color: C.textMuted, marginTop: 6 }}>
                        Why not automated: {h.why_not_automated}
                      </div>
                    )}
                  </div>
                ))}
              </div>
            </div>
          )}

          <BriefMeta
            model={state.latest.model}
            dateRange={state.latest.date_range}
            createdAt={state.latest.created_at}
          />
        </div>
      )}

      {state.latest?.status === "parse_error" && (
        <div style={{ fontSize: 13, color: C.warning, marginTop: 12 }}>
          The last run did not return valid JSON; its raw text is stored on the run.
        </div>
      )}
    </Card>
  );
}

// ── Applied changes + results ───────────────────────────────────────────────
function DeltaCell({ value }) {
  if (value == null) return <span style={{ color: C.textMuted }}>—</span>;
  const up = value > 0;
  return (
    <span style={{ color: up ? C.success : value < 0 ? C.error : C.textMuted }}>
      {up ? "+" : ""}{value}%
    </span>
  );
}

function WindowBlock({ w, label }) {
  if (!w) {
    return (
      <div style={{ fontSize: 12, color: C.textMuted, fontStyle: "italic" }}>
        {label}: not yet — the window has not elapsed
      </div>
    );
  }
  return (
    <div style={{ border: `1px solid ${C.border}`, borderRadius: 4, padding: 10, background: C.bgSubtle }}>
      <div style={{ fontSize: 11, fontWeight: 600, color: C.textMuted, textTransform: "uppercase", marginBottom: 6 }}>
        {label} · {w.from} → {w.to}
      </div>
      <div style={{ overflowX: "auto" }}>
        <table style={{ width: "100%", borderCollapse: "collapse", fontSize: 12 }}>
          <thead><tr style={{ textAlign: "left", color: C.textMuted }}>
            {["", "Impr.", "Clicks", "CTR", "Cost", "Conv."].map(h => (
              <th key={h} style={{ padding: "0 8px 4px 0", fontWeight: 500 }}>{h}</th>
            ))}
          </tr></thead>
          <tbody>
            <tr>
              <td style={{ padding: "3px 8px 3px 0", color: C.textMuted }}>after</td>
              <td>{fmtInt(w.entity.impressions)}</td><td>{fmtInt(w.entity.clicks)}</td>
              <td>{fmtPct(w.entity.ctr)}</td><td>{fmtMoney(w.entity.cost)}</td>
              <td>{fmtInt(w.entity.conversions)}</td>
            </tr>
            <tr>
              <td style={{ padding: "3px 8px 3px 0", color: C.textMuted }}>vs before</td>
              <td><DeltaCell value={w.delta.impressions} /></td><td><DeltaCell value={w.delta.clicks} /></td>
              <td><DeltaCell value={w.delta.ctr} /></td><td><DeltaCell value={w.delta.cost} /></td>
              <td><DeltaCell value={w.delta.conversions} /></td>
            </tr>
            <tr>
              <td style={{ padding: "3px 8px 3px 0", color: C.textMuted }}>account, same window</td>
              <td><DeltaCell value={w.accountDelta.impressions} /></td><td><DeltaCell value={w.accountDelta.clicks} /></td>
              <td><DeltaCell value={w.accountDelta.ctr} /></td><td><DeltaCell value={w.accountDelta.cost} /></td>
              <td><DeltaCell value={w.accountDelta.conversions} /></td>
            </tr>
          </tbody>
        </table>
      </div>
      {w.caveats?.length > 0 && (
        <ul style={{ fontSize: 11, color: C.textMuted, margin: "8px 0 0", paddingLeft: 16, lineHeight: 1.5 }}>
          {w.caveats.map((c, i) => <li key={i}>{c}</li>)}
        </ul>
      )}
    </div>
  );
}

function AdsChangesPanel({ customerId }) {
  const [data, setData] = useState(null);
  const [openId, setOpenId] = useState(null);
  const [refreshing, setRefreshing] = useState(false);

  const load = () => {
    if (!customerId) return;
    fetch(`/api/ads/changes?customerId=${encodeURIComponent(customerId)}&external=1`)
      .then(r => r.json()).then(setData).catch(() => setData({ changes: [] }));
  };
  useEffect(() => { load(); /* eslint-disable-next-line */ }, [customerId]);

  // Fill in any post-windows that have matured since the last visit. Cheap and
  // idempotent — the cron does the same thing on a schedule.
  const refreshResults = async () => {
    setRefreshing(true);
    await fetch("/api/cron/ads-results", { method: "POST" }).catch(() => {});
    setRefreshing(false);
    load();
  };

  const rows = data?.changes || [];
  return (
    <Card>
      <SectionTitle action={
        <SmallButton onClick={refreshResults} disabled={refreshing}>
          {refreshing ? "Measuring…" : "Refresh results"}
        </SmallButton>
      }>
        Changes &amp; results
        {data && !data.writesEnabled && (
          <span style={{ marginLeft: 8 }}><Badge variant="warning">dry run</Badge></span>
        )}
      </SectionTitle>

      {rows.length === 0 && (
        <div style={{ fontSize: 13, color: C.textMuted }}>
          No changes have been applied for this account yet.
        </div>
      )}

      <div style={{ display: "grid", gap: 8 }}>
        {rows.map(r => (
          <div key={r.id} style={{ border: `1px solid ${C.border}`, borderRadius: 4 }}>
            <button onClick={() => setOpenId(openId === r.id ? null : r.id)} style={{
              display: "flex", alignItems: "center", gap: 10, width: "100%", textAlign: "left",
              padding: "10px 12px", background: C.bgSurface, border: "none", borderRadius: 4,
              cursor: "pointer", fontFamily: "Roboto, sans-serif", fontSize: 13, color: C.textPrimary,
            }}>
              <span style={{ color: C.textMuted, fontSize: 11 }}>{openId === r.id ? "▾" : "▸"}</span>
              <Badge variant={r.status === "applied" ? "success" : "error"}>{r.status}</Badge>
              {r.dry_run && <Badge variant="warning">dry run</Badge>}
              <Badge variant="neutral">{PROPOSAL_LABEL[r.type] || r.type}</Badge>
              <span style={{ flex: 1 }}>{r.target_label || r.summary}</span>
              <span style={{ fontSize: 11, color: C.textMuted }}>
                {r.applied_at ? new Date(r.applied_at).toLocaleDateString() : "—"}
              </span>
            </button>
            {openId === r.id && (
              <div style={{ padding: "0 12px 12px", display: "grid", gap: 10 }}>
                {r.error && <div style={{ fontSize: 12, color: C.error }}>{r.error}</div>}
                {r.dry_run && (
                  <div style={{ fontSize: 12, color: C.textMuted }}>
                    Dry run — nothing was sent to Google, so there is nothing to measure.
                  </div>
                )}
                {r.applied_snapshot?.entity && (
                  <div style={{ fontSize: 12, color: C.textSecondary }}>
                    <span style={{ color: C.textMuted, fontWeight: 500 }}>At apply (30d before): </span>
                    {fmtInt(r.applied_snapshot.entity.impressions)} impr ·{" "}
                    {fmtInt(r.applied_snapshot.entity.clicks)} clicks ·{" "}
                    {fmtPct(r.applied_snapshot.entity.ctr)} CTR ·{" "}
                    {fmtMoney(r.applied_snapshot.entity.cost)} ·{" "}
                    {fmtInt(r.applied_snapshot.entity.conversions)} conv
                  </div>
                )}
                {!r.dry_run && <WindowBlock w={r.post_14d} label="14 days after" />}
                {!r.dry_run && <WindowBlock w={r.post_30d} label="30 days after" />}
              </div>
            )}
          </div>
        ))}
      </div>

      {data?.external && (
        <div style={{ marginTop: 18 }}>
          <div style={{ fontSize: 12, fontWeight: 500, color: C.textMuted, textTransform: "uppercase", marginBottom: 8 }}>
            Everything that changed in this account ({data.external.total} in 30 days)
          </div>
          <div style={{ fontSize: 12, color: C.textSecondary, marginBottom: 8 }}>
            Including changes this app did not make — a human in the Google Ads UI, or Google
            applying its own recommendations.
            {data.external.autoApply?.active && (
              <strong style={{ color: C.error }}>
                {" "}Auto-apply is active: {data.external.autoApply.count} change(s) made by Google itself.
              </strong>
            )}
          </div>
          <div style={{ maxHeight: 260, overflowY: "auto", border: `1px solid ${C.border}`, borderRadius: 4 }}>
            {data.external.events.map((e, i) => (
              <div key={i} style={{
                display: "flex", gap: 10, alignItems: "baseline", padding: "6px 10px",
                borderTop: i ? `1px solid ${C.border}` : "none", fontSize: 12,
              }}>
                <span style={{ color: C.textMuted, whiteSpace: "nowrap" }}>{(e.at || "").slice(0, 16)}</span>
                <Badge variant={/RECOMMENDATIONS_SUBSCRIPTION/.test(e.clientType) ? "error" : e.ours ? "success" : "neutral"}>
                  {/RECOMMENDATIONS_SUBSCRIPTION/.test(e.clientType) ? "Google auto" : e.ours ? "us" : "manual"}
                </Badge>
                <span style={{ color: C.textPrimary }}>{e.resourceType} {e.operation}</span>
                <span style={{ color: C.textMuted, flex: 1, overflow: "hidden", textOverflow: "ellipsis", whiteSpace: "nowrap" }}>
                  {e.userEmail}
                </span>
              </div>
            ))}
          </div>
        </div>
      )}
    </Card>
  );
}

// ── Channel experiments (Phase 2, item 7) ────────────────────────────────────
// A paid channel with no API of its own — the ChatGPT Ads pilot is the first —
// judged entirely on our own data: leads carrying the experiment's utm_source,
// and how many of them became real trial accounts. Spend is the one number a
// human types in. Nothing here writes to any ad account.

const OUTCOME_BADGE = {
  trial:                { variant: "success", label: "trial" },
  awaiting_review:      { variant: "warning", label: "held for review" },
  awaiting_confirmation:{ variant: "neutral", label: "not confirmed" },
  existing_account:     { variant: "info",    label: "existing account" },
  not_confirmed:        { variant: "neutral", label: "not confirmed" },
  dismissed:            { variant: "neutral", label: "dismissed" },
};

function ExperimentCard({ exp, onChange }) {
  const r = exp.result;
  const [spend, setSpend] = useState(String(exp.spend ?? 0));
  const [saving, setSaving] = useState(false);
  const [showLeads, setShowLeads] = useState(false);
  const [err, setErr] = useState(null);

  useEffect(() => { setSpend(String(exp.spend ?? 0)); }, [exp.spend]);

  const patch = async (body) => {
    setSaving(true); setErr(null);
    try {
      const res = await fetch(`/api/experiments/${exp.id}`, {
        method: "PATCH",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify(body),
      });
      const d = await res.json();
      if (!res.ok) setErr(d.error || "Save failed.");
      else onChange(d.experiment);
    } catch { setErr("Save failed."); }
    setSaving(false);
  };

  if (!r) {
    return (
      <Card style={{ padding: 16 }}>
        <div style={{ fontSize: 13, fontWeight: 600 }}>{exp.name}</div>
        <div style={{ fontSize: 12, color: C.error, marginTop: 6 }}>
          Results unavailable — {exp.resultError || "unknown error"}
        </div>
      </Card>
    );
  }

  const decisionBadge = exp.decision === "keep" ? "success"
    : exp.decision === "kill" ? "error" : "info";

  return (
    <Card style={{ padding: 16 }}>
      {/* Header */}
      <div style={{ display: "flex", alignItems: "center", gap: 10, flexWrap: "wrap", marginBottom: 12 }}>
        <span style={{ fontSize: 14, fontWeight: 600, color: C.textPrimary }}>{exp.name}</span>
        <Badge variant="neutral">{exp.channel}</Badge>
        <Badge variant={decisionBadge}>{exp.decision}</Badge>
        {r.windowClosed && <Badge variant="neutral">window closed</Badge>}
        <code style={{ fontSize: 11, color: C.textMuted, background: C.bgSubtle, padding: "2px 6px", borderRadius: 3 }}>
          utm_source={exp.utm_source}
        </code>
        <span style={{ flex: 1 }} />
        <span style={{ fontSize: 11, color: C.textMuted }}>
          {exp.start_date} → {exp.end_date || "open-ended"} · day {r.daysElapsed}
          {r.daysRemaining !== null && !r.windowClosed && ` · ${r.daysRemaining} day(s) left`}
        </span>
      </div>

      {/* The verdict line — the only number the keep/kill rule looks at. */}
      <div style={{
        border: `1px solid ${r.thresholdMet ? C.success : C.border}`,
        background: r.thresholdMet ? "#e8f5e9" : C.bgSubtle,
        borderRadius: 4, padding: "10px 12px", marginBottom: 14,
      }}>
        <div style={{ fontSize: 13, color: C.textPrimary, fontWeight: 500 }}>
          {r.trials} of {exp.threshold} confirmed trial(s) —{" "}
          {r.thresholdMet
            ? "threshold met."
            : `${r.stillNeeded} more needed${r.daysRemaining !== null && !r.windowClosed
                ? ` in the remaining ${r.daysRemaining} day(s)` : ""}.`}
        </div>
        <div style={{ marginTop: 8 }}>
          <MiniBar
            pct={exp.threshold ? (r.trials / exp.threshold) * 100 : 0}
            color={r.thresholdMet ? C.success : C.blue}
          />
        </div>
        {r.projection && (
          <div style={{ fontSize: 11, color: C.textMuted, marginTop: 7 }}>{r.projection.note}</div>
        )}
      </div>

      {/* Funnel. Trials and confirmations are shown separately on purpose —
          they are not the same number, and the gap is where the overstatement
          would otherwise hide. */}
      <div style={{ display: "grid", gridTemplateColumns: "repeat(6, 1fr)", gap: 10, marginBottom: 14 }}>
        <Stat label="Leads" value={fmtInt(r.leads)} sub="carried this UTM" />
        <Stat label="Confirmed" value={fmtInt(r.confirmed)} sub="clicked confirm" />
        <Stat label="Trials" value={fmtInt(r.trials)} sub="real accounts"
              color={r.trials > 0 ? C.success : undefined} />
        <Stat label="Held" value={fmtInt(r.awaitingReview)} sub="in review queue"
              color={r.awaitingReview > 0 ? C.warning : undefined} />
        <Stat label="Paid" value={fmtInt(r.converted)}
              sub={r.mrr > 0 ? `${fmtMoney(r.mrr)} MRR` : "trial → paid"} />
        <Stat label="Cost / trial"
              value={r.costPerTrial === null ? "—" : fmtMoney(r.costPerTrial)}
              sub={r.costPerTrial === null
                ? (r.spend > 0 ? "no trials yet" : "no spend entered")
                : `${fmtMoney(r.spend)} spent`} />
      </div>

      {/* Spend + budget. */}
      <div style={{ display: "flex", alignItems: "center", gap: 12, flexWrap: "wrap", marginBottom: 12 }}>
        <label style={{ fontSize: 12, color: C.textMuted }}>Spend to date $</label>
        <input
          type="number" min="0" step="0.01" value={spend}
          onChange={(e) => setSpend(e.target.value)}
          style={{
            width: 100, height: 28, padding: "0 8px", fontSize: 12,
            border: `1px solid ${C.border}`, borderRadius: 4,
            fontFamily: "Roboto, sans-serif", background: C.bgSurface, color: C.textPrimary,
          }}
        />
        <SmallButton
          variant="primary" disabled={saving || String(exp.spend ?? 0) === spend}
          onClick={() => patch({ spend: Number(spend) })}
        >{saving ? "Saving…" : "Save spend"}</SmallButton>

        {exp.budget_cap != null && (
          <div style={{ flex: 1, minWidth: 180 }}>
            <div style={{ fontSize: 11, color: r.overBudget ? C.error : C.textMuted, marginBottom: 4 }}>
              {fmtMoney(r.spend)} of {fmtMoney(exp.budget_cap)} cap
              {r.budgetUsedPct !== null && ` (${r.budgetUsedPct}%)`}
              {r.overBudget && " — over cap"}
            </div>
            <MiniBar pct={r.budgetUsedPct || 0} color={r.overBudget ? C.error : C.blue} />
          </div>
        )}

        <span style={{ fontSize: 11, color: C.textMuted }}>
          {exp.spend_updated_at
            ? `updated ${new Date(exp.spend_updated_at).toLocaleDateString()}`
            : "never updated"}
        </span>
      </div>

      {err && <div style={{ fontSize: 12, color: C.error, marginBottom: 10 }}>{err}</div>}

      {/* Caveats — verbatim, never summarised. */}
      {r.caveats.length > 0 && (
        <ul style={{ fontSize: 11, color: C.textMuted, margin: "0 0 12px", paddingLeft: 16, lineHeight: 1.6 }}>
          {r.caveats.map((c, i) => <li key={i}>{c}</li>)}
        </ul>
      )}

      {/* Decision + the lead list behind the numbers. */}
      <div style={{ display: "flex", gap: 8, alignItems: "center", flexWrap: "wrap" }}>
        <span style={{ fontSize: 12, color: C.textMuted }}>Decision:</span>
        <SmallButton variant={exp.decision === "keep" ? "success" : "secondary"}
          disabled={saving} onClick={() => patch({ decision: "keep" })}>Keep</SmallButton>
        <SmallButton variant={exp.decision === "kill" ? "danger" : "secondary"}
          disabled={saving} onClick={() => patch({ decision: "kill" })}>Kill</SmallButton>
        {exp.decision !== "running" && (
          <SmallButton disabled={saving} onClick={() => patch({ decision: "running" })}>
            Reopen
          </SmallButton>
        )}
        <span style={{ flex: 1 }} />
        {r.leads > 0 && (
          <SmallButton onClick={() => setShowLeads(!showLeads)}>
            {showLeads ? "Hide" : "Show"} the {Math.min(r.leads, 50)} lead(s)
          </SmallButton>
        )}
      </div>

      {showLeads && (
        <div style={{ marginTop: 10, border: `1px solid ${C.border}`, borderRadius: 4, maxHeight: 260, overflowY: "auto" }}>
          {r.recent.map((l, i) => {
            const b = OUTCOME_BADGE[l.outcome] || OUTCOME_BADGE.not_confirmed;
            return (
              <div key={l.id} style={{
                display: "flex", gap: 10, alignItems: "baseline", padding: "6px 10px",
                borderTop: i ? `1px solid ${C.border}` : "none", fontSize: 12,
              }}>
                <span style={{ color: C.textMuted, whiteSpace: "nowrap" }}>
                  {(l.createdAt || "").slice(0, 10)}
                </span>
                <Badge variant={b.variant}>{b.label}</Badge>
                {l.converted && <Badge variant="success">paid</Badge>}
                <span style={{ color: C.textPrimary, flex: 1, overflow: "hidden", textOverflow: "ellipsis", whiteSpace: "nowrap" }}>
                  {l.dealership || l.email || "—"}
                </span>
              </div>
            );
          })}
        </div>
      )}

      {exp.notes && (
        <div style={{ fontSize: 11, color: C.textMuted, marginTop: 10, fontStyle: "italic" }}>
          {exp.notes}
        </div>
      )}
    </Card>
  );
}

function NewExperimentForm({ onCreated, onCancel }) {
  const today = new Date().toISOString().slice(0, 10);
  const [f, setF] = useState({
    name: "", channel: "", utm_source: "", start_date: today,
    end_date: "", budget_cap: "", threshold: 2, notes: "",
  });
  const [busy, setBusy] = useState(false);
  const [err, setErr] = useState(null);
  const set = (k) => (e) => setF({ ...f, [k]: e.target.value });

  const input = {
    height: 28, padding: "0 8px", fontSize: 12, width: "100%",
    border: `1px solid ${C.border}`, borderRadius: 4,
    fontFamily: "Roboto, sans-serif", background: C.bgSurface, color: C.textPrimary,
  };
  const label = { fontSize: 11, color: C.textMuted, display: "block", marginBottom: 4 };

  const submit = async () => {
    setBusy(true); setErr(null);
    try {
      const res = await fetch("/api/experiments", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify(f),
      });
      const d = await res.json();
      if (!res.ok) setErr(d.error || "Could not create.");
      else onCreated(d.experiment);
    } catch { setErr("Could not create."); }
    setBusy(false);
  };

  return (
    <Card style={{ padding: 16, background: C.bgSubtle }}>
      <div style={{ display: "grid", gridTemplateColumns: "repeat(4, 1fr)", gap: 12, marginBottom: 12 }}>
        <div><label style={label}>Name</label>
          <input style={input} value={f.name} onChange={set("name")} placeholder="Reddit Ads pilot" /></div>
        <div><label style={label}>Channel</label>
          <input style={input} value={f.channel} onChange={set("channel")} placeholder="Reddit Ads" /></div>
        <div><label style={label}>utm_source (must match the ad URL)</label>
          <input style={input} value={f.utm_source} onChange={set("utm_source")} placeholder="reddit_ads" /></div>
        <div><label style={label}>Keep if ≥ N trials</label>
          <input style={input} type="number" min="1" value={f.threshold} onChange={set("threshold")} /></div>
        <div><label style={label}>Start</label>
          <input style={input} type="date" value={f.start_date} onChange={set("start_date")} /></div>
        <div><label style={label}>End (optional)</label>
          <input style={input} type="date" value={f.end_date} onChange={set("end_date")} /></div>
        <div><label style={label}>Budget cap $</label>
          <input style={input} type="number" min="0" value={f.budget_cap} onChange={set("budget_cap")} placeholder="500" /></div>
        <div><label style={label}>Notes</label>
          <input style={input} value={f.notes} onChange={set("notes")} /></div>
      </div>
      {err && <div style={{ fontSize: 12, color: C.error, marginBottom: 10 }}>{err}</div>}
      <div style={{ display: "flex", gap: 8 }}>
        <SmallButton variant="primary" disabled={busy} onClick={submit}>
          {busy ? "Creating…" : "Create experiment"}
        </SmallButton>
        <SmallButton onClick={onCancel}>Cancel</SmallButton>
      </div>
    </Card>
  );
}

function ChannelExperimentsPanel() {
  const [data, setData] = useState(null);
  const [adding, setAdding] = useState(false);

  const load = () => {
    fetch("/api/experiments").then(r => r.json()).then(setData)
      .catch(() => setData({ experiments: [] }));
  };
  useEffect(load, []);

  const replace = (exp) => setData(d => ({
    ...d, experiments: (d?.experiments || []).map(e => e.id === exp.id ? exp : e),
  }));

  const list = data?.experiments || [];
  return (
    <Card>
      <SectionTitle action={
        <SmallButton onClick={() => setAdding(!adding)}>
          {adding ? "Close" : "New experiment"}
        </SmallButton>
      }>
        Channel experiments
      </SectionTitle>

      <div style={{ fontSize: 12, color: C.textSecondary, marginBottom: 14 }}>
        Paid channels with no reporting API of their own, measured against our own data.
        A <strong>trial</strong> here means a provisioned account — not a lead, and not a
        confirmed email. Spend is entered by hand; everything else is computed from
        leads carrying the experiment&apos;s <code>utm_source</code>.
      </div>

      {data?.migrationPending && (
        <div style={{ fontSize: 12, color: C.warning }}>{data.detail}</div>
      )}

      {adding && (
        <div style={{ marginBottom: 16 }}>
          <NewExperimentForm
            onCreated={(exp) => { setAdding(false); setData(d => ({ ...d, experiments: [exp, ...(d?.experiments || [])] })); }}
            onCancel={() => setAdding(false)}
          />
        </div>
      )}

      {!data && <div style={{ fontSize: 13, color: C.textMuted }}>Loading…</div>}

      {data && !data.migrationPending && list.length === 0 && (
        <div style={{ fontSize: 13, color: C.textMuted }}>
          No experiments yet. Create one before the spend starts — leads are matched by
          arrival date, so an experiment added after the fact will miss everything that
          arrived before its start date.
        </div>
      )}

      <div style={{ display: "grid", gap: 14 }}>
        {list.map(e => <ExperimentCard key={e.id} exp={e} onChange={replace} />)}
      </div>
    </Card>
  );
}

// ── SEO (Search Console) ──────────────────────────────────────────────────────
function SeoPanel() {
  const [days, setDays] = useState(30);
  const { loading, data, refreshing, refresh } = useGoogleReport("/api/google/seo", days);
  const d = data?.data;

  // Position trend: Search Console reports average position where LOWER is
  // better, so the arrow is inverted relative to every other metric here.
  const trend = d?.trend || [];
  const firstHalf = trend.slice(0, Math.floor(trend.length / 2));
  const lastHalf  = trend.slice(Math.floor(trend.length / 2));
  const avg = (rows) => rows.length ? rows.reduce((s, r) => s + r.position, 0) / rows.length : 0;
  const posDelta = trend.length >= 4 ? avg(firstHalf) - avg(lastHalf) : null;

  return (
    <div style={{ display: "grid", gap: 20 }}>
      <Card>
        <SectionTitle action={<DateRange days={days} onChange={setDays} onRefresh={refresh} refreshing={refreshing} />}>
          Search Console {data?.site && (
            <span style={{ fontSize: 12, fontWeight: 400, color: C.textMuted }}>· {data.site}</span>
          )}
        </SectionTitle>

        {loading && <div style={{ fontSize: 13, color: C.textMuted }}>Loading…</div>}

        {!loading && data && !data.connected && (
          <NotConnected
            title="Search Console not connected"
            reason={data.reason === "not-connected"
              ? "Connect Google on the Overview tab to enable Search Console reporting."
              : "Google is connected but no Search Console site is configured."}
            missing={data.missing}
            note="GSC_SITE_URL is either a URL prefix (https://www.dealeraddendums.com/) or a domain property (sc-domain:dealeraddendums.com)."
          />
        )}

        {!loading && data?.error && data.connected && (
          <div style={{ fontSize: 13, color: C.error }}>Search Console error — {data.error}</div>
        )}

        {!loading && d && (
          <div style={{ display: "grid", gridTemplateColumns: "repeat(4, 1fr)", gap: 16 }}>
            <Stat label="Clicks" value={fmtInt(d.totals.clicks)} />
            <Stat label="Impressions" value={fmtInt(d.totals.impressions)} />
            <Stat label="CTR" value={fmtPct(d.totals.ctr)} />
            <Stat
              label="Avg Position"
              value={fmtPos(d.totals.position)}
              sub={posDelta === null ? "lower is better"
                : posDelta > 0 ? `improved ${posDelta.toFixed(1)} vs first half`
                : `down ${Math.abs(posDelta).toFixed(1)} vs first half`}
              color={posDelta === null ? undefined : posDelta > 0 ? C.success : C.warning}
            />
          </div>
        )}
      </Card>

      {d && (
        <div style={{ display: "grid", gridTemplateColumns: "1fr 1fr", gap: 20 }}>
          <Card>
            <SectionTitle>Top queries</SectionTitle>
            {d.queries.length === 0 && <div style={{ fontSize: 13, color: C.textMuted }}>No query data in range.</div>}
            {d.queries.map((q, i) => (
              <div key={i} style={{
                display: "grid", gridTemplateColumns: "1fr auto auto auto",
                gap: 10, padding: "7px 0", borderBottom: `1px solid ${C.border}`, fontSize: 13,
              }}>
                <span style={{ color: C.textPrimary, overflow: "hidden", textOverflow: "ellipsis" }}>{q.query}</span>
                <span style={{ color: C.textSecondary }}>{fmtInt(q.clicks)} clk</span>
                <span style={{ color: C.textMuted }}>{fmtPct(q.ctr)}</span>
                <span style={{ color: C.textMuted }}>#{fmtPos(q.position)}</span>
              </div>
            ))}
          </Card>
          <Card>
            <SectionTitle>Top pages</SectionTitle>
            {d.pages.map((p, i) => (
              <div key={i} style={{
                display: "grid", gridTemplateColumns: "1fr auto auto",
                gap: 10, padding: "7px 0", borderBottom: `1px solid ${C.border}`, fontSize: 13,
              }}>
                <span style={{ color: C.textPrimary, overflow: "hidden", textOverflow: "ellipsis" }}>
                  {p.page.replace(/^https?:\/\/[^/]+/, "") || "/"}
                </span>
                <span style={{ color: C.textSecondary }}>{fmtInt(p.clicks)} clk</span>
                <span style={{ color: C.textMuted }}>#{fmtPos(p.position)}</span>
              </div>
            ))}
          </Card>
        </div>
      )}
    </div>
  );
}

// ── Recommendations / Approvals ───────────────────────────────────────────────
// Phase 1 ships this empty on purpose: nothing produces proposed changes yet.
// The UI and endpoints exist now so Phase 2/3 producers drop in without rework.
function ApprovalsPanel() {
  const [rows, setRows] = useState(null);
  const [busyId, setBusyId] = useState(null);
  const [note, setNote] = useState(null);
  const [openId, setOpenId] = useState(null);
  const [selected, setSelected] = useState(() => new Set());
  const [applying, setApplying] = useState(false);
  const [applyResult, setApplyResult] = useState(null);
  const [writesEnabled, setWritesEnabled] = useState(null);
  const [filter, setFilter] = useState("pending");

  const load = () => {
    fetch(`/api/proposed-changes?status=${filter}`)
      .then(r => r.json())
      .then(d => { setRows(d.changes || []); setSelected(new Set()); })
      .catch(() => setRows([]));
    // The apply endpoint is the authority on whether writes are armed; ask the
    // changes endpoint, which reports the same flag without mutating anything.
    fetch("/api/ads/changes")
      .then(r => r.json()).then(d => setWritesEnabled(!!d.writesEnabled)).catch(() => {});
  };
  useEffect(() => { load(); /* eslint-disable-next-line */ }, [filter]);

  const decide = async (id, action) => {
    setBusyId(id);
    const res = await fetch(`/api/proposed-changes/${id}`, {
      method: "POST", headers: { "Content-Type": "application/json" },
      body: JSON.stringify({ action }),
    }).then(r => r.json()).catch(() => ({ error: "Request failed" }));
    setBusyId(null);
    setNote(res.note || res.error || null);
    load();
  };

  const toggle = (id) => setSelected(prev => {
    const next = new Set(prev);
    if (next.has(id)) next.delete(id); else next.add(id);
    return next;
  });

  const applySelected = async () => {
    const ids = Array.from(selected);
    if (!ids.length) return;
    if (!confirm(
      writesEnabled
        ? `Apply ${ids.length} approved change(s) to Google Ads? This is live and spends real money.`
        : `Dry run ${ids.length} change(s)? ADS_WRITES_ENABLED is off, so nothing will be sent to Google.`
    )) return;
    setApplying(true); setApplyResult(null);
    const res = await fetch("/api/ads/apply", {
      method: "POST", headers: { "Content-Type": "application/json" },
      body: JSON.stringify({ ids }),
    }).then(r => r.json()).catch(() => ({ error: "Request failed" }));
    setApplying(false);
    setApplyResult(res);
    load();
  };

  const approved = (rows || []).filter(r => r.status === "approved");

  return (
    <Card>
      <SectionTitle action={
        <div style={{ display: "flex", gap: 6, alignItems: "center" }}>
          {["pending", "approved", "applied", "rejected", "all"].map(f => (
            <button key={f} onClick={() => setFilter(f)} style={{
              height: 28, padding: "0 10px", fontSize: 12,
              background: filter === f ? C.blue : C.bgSurface,
              color: filter === f ? "#fff" : C.textPrimary,
              border: `1px solid ${filter === f ? C.blue : C.border}`,
              borderRadius: 4, cursor: "pointer", fontFamily: "Roboto, sans-serif",
            }}>{f}</button>
          ))}
          <SmallButton onClick={load}>Refresh</SmallButton>
        </div>
      }>
        Recommendations &amp; Approvals
      </SectionTitle>

      <p style={{ fontSize: 13, color: C.textSecondary, margin: "0 0 12px" }}>
        Anything that would change a Google Ads account lands here first. Approving records the
        decision; nothing reaches Google until you then run Apply on the approved rows.
      </p>

      {writesEnabled === false && (
        <div style={{
          border: `1px solid ${C.warning}`, background: "#fff8ec", borderRadius: 4,
          padding: "10px 12px", marginBottom: 12,
        }}>
          <div style={{ fontSize: 13, fontWeight: 600, color: C.textPrimary, marginBottom: 4 }}>
            Dry run — Ads writes are disabled
          </div>
          <div style={{ fontSize: 12, color: C.textSecondary }}>
            <code>ADS_WRITES_ENABLED</code> is not <code>true</code>, so Apply records exactly what
            it <em>would</em> send to Google and sends nothing. Set it to <code>true</code> in
            <code> .env.production</code> and restart to arm live writes.
          </div>
        </div>
      )}
      {writesEnabled === true && (
        <div style={{
          border: `1px solid ${C.error}`, background: "#ffebee", borderRadius: 4,
          padding: "10px 12px", marginBottom: 12, fontSize: 12, color: C.textSecondary,
        }}>
          <strong style={{ color: C.textPrimary }}>Live writes are armed.</strong> Applying an
          approved change will modify the Google Ads account and can spend money.
        </div>
      )}

      {note && (
        <div style={{
          fontSize: 12, color: C.textSecondary, background: C.bgSubtle,
          border: `1px solid ${C.border}`, borderRadius: 4, padding: "8px 10px", marginBottom: 12,
        }}>{note}</div>
      )}

      {applyResult && (
        <div style={{
          fontSize: 12, color: C.textSecondary, background: C.bgSubtle,
          border: `1px solid ${C.border}`, borderRadius: 4, padding: "10px 12px", marginBottom: 12,
        }}>
          <div style={{ fontWeight: 600, color: C.textPrimary, marginBottom: 4 }}>
            {applyResult.dryRun ? "Dry run complete" : "Applied"} — {applyResult.applied} ok,
            {" "}{applyResult.failed} failed
          </div>
          {applyResult.note && <div style={{ marginBottom: 6 }}>{applyResult.note}</div>}
          {(applyResult.results || []).filter(r => !r.ok).map(r => (
            <div key={r.id} style={{ color: C.error }}>{r.summary}: {r.error}</div>
          ))}
          {applyResult.dryRun && (applyResult.results || []).filter(r => r.ok).map(r => (
            <pre key={r.id} style={{
              fontSize: 11, fontFamily: "monospace", whiteSpace: "pre-wrap",
              wordBreak: "break-word", margin: "6px 0 0",
            }}>{r.summary}\n{JSON.stringify(r.requests, null, 1)}</pre>
          ))}
        </div>
      )}

      {approved.length > 0 && (
        <div style={{
          display: "flex", alignItems: "center", gap: 10, marginBottom: 12,
          padding: "8px 10px", border: `1px solid ${C.border}`, borderRadius: 4,
        }}>
          <span style={{ fontSize: 12, color: C.textSecondary }}>
            {selected.size} of {approved.length} approved selected
            {selected.size > 25 && (
              <strong style={{ color: C.error }}> — max 25 per batch</strong>
            )}
          </span>
          <SmallButton onClick={() => setSelected(new Set(approved.slice(0, 25).map(r => r.id)))}>
            Select all (max 25)
          </SmallButton>
          <SmallButton variant={writesEnabled ? "danger" : "primary"}
            disabled={applying || selected.size === 0 || selected.size > 25}
            onClick={applySelected}>
            {applying ? "Applying…" : writesEnabled ? `Apply ${selected.size} to Google` : `Dry run ${selected.size}`}
          </SmallButton>
        </div>
      )}

      {rows === null && <div style={{ fontSize: 13, color: C.textMuted }}>Loading…</div>}

      {rows?.length === 0 && (
        <NotConnected
          title={`No ${filter === "all" ? "" : filter + " "}changes`}
          reason={filter === "pending"
            ? "Nothing is waiting for approval. Run a Deep Ads Analysis from the Ads tab to generate proposals."
            : "Nothing in this state."}
        />
      )}

      <div style={{ display: "grid", gap: 8 }}>
        {rows?.map(r => (
          <div key={r.id} style={{ border: `1px solid ${C.border}`, borderRadius: 4, padding: 12 }}>
            <div style={{ display: "flex", justifyContent: "space-between", alignItems: "flex-start", gap: 12 }}>
              <div style={{ display: "flex", gap: 10, alignItems: "flex-start", flex: 1, minWidth: 0 }}>
                {r.status === "approved" && (
                  <input type="checkbox" checked={selected.has(r.id)} onChange={() => toggle(r.id)}
                         style={{ marginTop: 4, cursor: "pointer" }} />
                )}
                <div style={{ flex: 1, minWidth: 0 }}>
                  <div style={{ display: "flex", gap: 8, alignItems: "center", flexWrap: "wrap" }}>
                    <Badge variant="info">{PROPOSAL_LABEL[r.type] || r.type}</Badge>
                    <Badge variant={
                      r.status === "applied" ? "success" : r.status === "failed" ? "error"
                      : r.status === "approved" ? "info" : r.status === "rejected" ? "neutral" : "warning"
                    }>{r.status}</Badge>
                    {r.recommendation_verdict && (
                      <Badge variant={VERDICT_VARIANT[r.recommendation_verdict] || "neutral"}>
                        {r.recommendation_verdict}
                      </Badge>
                    )}
                    {r.dry_run && r.status === "approved" && (
                      <Badge variant="warning">dry run recorded</Badge>
                    )}
                    {r.dry_run && r.status === "applied" && <Badge variant="warning">dry run</Badge>}
                  </div>
                  <div style={{ fontSize: 14, color: C.textPrimary, marginTop: 6 }}>
                    {r.summary || r.target_label || "Proposed change"}
                  </div>
                  <div style={{ fontSize: 12, color: C.textMuted, marginTop: 4 }}>
                    {new Date(r.created_at).toLocaleString()}{r.source ? ` · ${r.source}` : ""}
                    {r.target_label ? ` · ${r.target_label}` : ""}
                  </div>
                  <button onClick={() => setOpenId(openId === r.id ? null : r.id)} style={{
                    marginTop: 6, background: "none", border: "none", padding: 0, cursor: "pointer",
                    fontSize: 12, color: C.blue, fontFamily: "Roboto, sans-serif",
                  }}>{openId === r.id ? "Hide detail" : "Show evidence & diff"}</button>
                  {openId === r.id && <ProposalDetail row={r} />}
                  {openId === r.id && r.dry_run && r.google_response?.requests && (
                    <div style={{ marginTop: 8 }}>
                      <div style={{ fontSize: 11, fontWeight: 600, color: C.textMuted, textTransform: "uppercase", marginBottom: 4 }}>
                        Dry run — exactly what would be sent to Google
                      </div>
                      <pre style={{
                        fontSize: 11, fontFamily: "monospace", background: C.bgSubtle,
                        border: `1px solid ${C.border}`, borderRadius: 4, padding: 8, margin: 0,
                        whiteSpace: "pre-wrap", wordBreak: "break-word",
                      }}>{JSON.stringify(r.google_response.requests, null, 1)}</pre>
                    </div>
                  )}
                </div>
              </div>
              {r.status === "pending" && (
                <div style={{ display: "flex", gap: 8, flexShrink: 0 }}>
                  <SmallButton variant="success" disabled={busyId === r.id}
                               onClick={() => decide(r.id, "approve")}>Approve</SmallButton>
                  <SmallButton variant="danger" disabled={busyId === r.id}
                               onClick={() => decide(r.id, "reject")}>Reject</SmallButton>
                </div>
              )}
            </div>
          </div>
        ))}
      </div>
    </Card>
  );
}

// ── Analyst (Claude-powered analysis) ─────────────────────────────────────────
// Assembles a snapshot from the three Google integrations, sends it to Claude,
// and renders the returned brief. Read-only: a recommendation is advice until
// someone acts on it — the Approvals queue is where they will become write
// actions (Phase 2).

const SEVERITY_VARIANT = {
  critical:    "error",
  warning:     "warning",
  opportunity: "info",
  info:        "neutral",
};

const EFFORT_LABEL = { low: "Low effort", med: "Medium effort", high: "High effort" };

const fmtMoney4 = (n) =>
  n == null ? "—" : `$${n < 0.01 ? n.toFixed(4) : n.toFixed(2)}`;

const fmtWhen = (iso) => {
  if (!iso) return "—";
  try { return new Date(iso).toLocaleString(); } catch { return iso; }
};

// Small print under each brief: which model produced it, how long it took, and
// roughly what it cost. Cheap to show and it stops "run it again" from feeling
// free when it isn't.
function BriefMeta({ model, runMs, usage, dateRange, approxSnapshotTokens, createdAt }) {
  const u = usage || (dateRange && dateRange.usage) || null;
  const ms = runMs != null ? runMs : (dateRange && dateRange.runMs);
  const snapTokens =
    approxSnapshotTokens != null
      ? approxSnapshotTokens
      : (dateRange && dateRange.approxSnapshotTokens);

  const bits = [];
  if (model) bits.push(model);
  if (createdAt) bits.push(fmtWhen(createdAt));
  if (dateRange && dateRange.startDate) {
    bits.push(`${dateRange.startDate} → ${dateRange.endDate}`);
  }
  if (ms != null) bits.push(`${(ms / 1000).toFixed(1)}s`);
  if (u) {
    bits.push(
      `${fmtInt(u.inputTokens)} in / ${fmtInt(u.outputTokens)} out` +
      (u.estimatedCostUsd != null ? ` · ~${fmtMoney4(u.estimatedCostUsd)}` : "")
    );
  }
  if (snapTokens != null) bits.push(`snapshot ~${fmtInt(snapTokens)} tok`);

  return (
    <div style={{ fontSize: 11, color: C.textMuted, marginTop: 14, lineHeight: 1.6 }}>
      {bits.join(" · ")}
    </div>
  );
}

function BriefBody({ brief, status, rawResponse }) {
  if (status === "parse_error") {
    return (
      <div>
        <div style={{
          border: `1px solid ${C.warning}`, background: "#fff8ec",
          borderRadius: 4, padding: "10px 12px", marginBottom: 14,
        }}>
          <div style={{ fontSize: 13, fontWeight: 600, color: C.textPrimary, marginBottom: 4 }}>
            The model did not return valid JSON
          </div>
          <div style={{ fontSize: 12, color: C.textSecondary }}>
            The run was stored with its raw text so nothing is lost. Running again
            usually resolves it.
          </div>
        </div>
        <pre style={{
          fontSize: 12, fontFamily: "monospace", whiteSpace: "pre-wrap",
          wordBreak: "break-word", background: C.bgSubtle, border: `1px solid ${C.border}`,
          borderRadius: 4, padding: 12, margin: 0, maxHeight: 400, overflow: "auto",
        }}>{rawResponse || "(no text captured)"}</pre>
      </div>
    );
  }
  if (!brief) {
    return <div style={{ fontSize: 13, color: C.textMuted }}>No brief in this run.</div>;
  }

  return (
    <div style={{ display: "grid", gap: 24 }}>
      <div style={{
        fontSize: 14, lineHeight: 1.7, color: C.textPrimary,
        background: C.bgSubtle, border: `1px solid ${C.border}`,
        borderRadius: 4, padding: 16,
      }}>
        {brief.summary}
      </div>

      {brief.findings?.length > 0 && (
        <div>
          <div style={{
            fontSize: 12, fontWeight: 500, color: C.textMuted,
            textTransform: "uppercase", marginBottom: 10,
          }}>
            Findings ({brief.findings.length})
          </div>
          <div style={{ display: "grid", gap: 10 }}>
            {brief.findings.map((f, i) => (
              <div key={i} style={{
                border: `1px solid ${C.border}`, borderRadius: 4, padding: 14,
                // Severity is carried on the left edge as well as the badge, so
                // the shape of a brief is readable at a glance while scrolling.
                borderLeft: `3px solid ${
                  f.severity === "critical" ? C.error
                  : f.severity === "warning" ? C.warning
                  : f.severity === "opportunity" ? C.blueLight
                  : C.borderStrong
                }`,
              }}>
                <div style={{
                  display: "flex", alignItems: "center", gap: 8,
                  marginBottom: 8, flexWrap: "wrap",
                }}>
                  <Badge variant={SEVERITY_VARIANT[f.severity] || "neutral"}>
                    {f.severity}
                  </Badge>
                  <Badge variant="neutral">{f.area}</Badge>
                  <span style={{ fontSize: 14, fontWeight: 600, color: C.textPrimary }}>
                    {f.title}
                  </span>
                </div>
                <div style={{ fontSize: 13, color: C.textSecondary, lineHeight: 1.6, marginBottom: 6 }}>
                  <span style={{ color: C.textMuted, fontWeight: 500 }}>Evidence: </span>
                  {f.evidence}
                </div>
                <div style={{ fontSize: 13, color: C.textSecondary, lineHeight: 1.6 }}>
                  <span style={{ color: C.textMuted, fontWeight: 500 }}>Diagnosis: </span>
                  {f.diagnosis}
                </div>
              </div>
            ))}
          </div>
        </div>
      )}

      {brief.recommendations?.length > 0 && (
        <div>
          <div style={{
            fontSize: 12, fontWeight: 500, color: C.textMuted,
            textTransform: "uppercase", marginBottom: 10,
          }}>
            Recommendations ({brief.recommendations.length})
          </div>
          <div style={{ display: "grid", gap: 10 }}>
            {brief.recommendations.map((r, i) => (
              <div key={i} style={{
                border: `1px solid ${C.border}`, borderRadius: 4, padding: 14,
                display: "flex", gap: 14, alignItems: "flex-start",
              }}>
                <div style={{
                  flexShrink: 0, width: 28, height: 28, borderRadius: 14,
                  background: C.blue, color: "#fff", fontSize: 13, fontWeight: 600,
                  display: "flex", alignItems: "center", justifyContent: "center",
                }}>{r.priority}</div>
                <div style={{ flex: 1, minWidth: 0 }}>
                  <div style={{
                    fontSize: 14, fontWeight: 600, color: C.textPrimary,
                    marginBottom: 8, lineHeight: 1.5,
                  }}>{r.action}</div>
                  <div style={{ fontSize: 13, color: C.textSecondary, lineHeight: 1.6, marginBottom: 4 }}>
                    <span style={{ color: C.textMuted, fontWeight: 500 }}>Why: </span>
                    {r.rationale}
                  </div>
                  <div style={{ fontSize: 13, color: C.textSecondary, lineHeight: 1.6, marginBottom: 10 }}>
                    <span style={{ color: C.textMuted, fontWeight: 500 }}>Expected impact: </span>
                    {r.expected_impact}
                  </div>
                  <div style={{ display: "flex", gap: 8, flexWrap: "wrap", alignItems: "center" }}>
                    <Badge variant={
                      r.effort === "low" ? "success" : r.effort === "high" ? "warning" : "neutral"
                    }>{EFFORT_LABEL[r.effort] || r.effort}</Badge>
                    <span style={{ fontSize: 12, color: C.textMuted }}>
                      Watch: <strong style={{ color: C.textSecondary }}>{r.watch_metric}</strong>
                    </span>
                  </div>
                </div>
              </div>
            ))}
          </div>
        </div>
      )}
    </div>
  );
}

function AnalystPanel() {
  const [latest, setLatest]   = useState(null);   // { analysis } | run result
  const [loading, setLoading] = useState(true);
  const [running, setRunning] = useState(false);
  const [error, setError]     = useState(null);
  const [notice, setNotice]   = useState(null);   // save/migration warnings
  const [history, setHistory] = useState([]);
  const [openId, setOpenId]   = useState(null);
  const [openRun, setOpenRun] = useState(null);

  const loadLatest = () =>
    fetch("/api/analyst/latest")
      .then(r => r.json())
      .then(d => {
        if (d.error) { setError(d.error); return; }
        if (d.migrationPending) setNotice(d.detail);
        setLatest(d.analysis ? {
          brief: d.analysis.brief,
          status: d.analysis.status,
          rawResponse: d.analysis.raw_response,
          model: d.analysis.model,
          dateRange: d.analysis.date_range,
          createdAt: d.analysis.created_at,
        } : null);
      })
      .catch(() => setError("Could not load the latest analysis"))
      .finally(() => setLoading(false));

  const loadHistory = () =>
    fetch("/api/analyst/history?limit=20")
      .then(r => r.json())
      .then(d => setHistory(d.analyses || []))
      .catch(() => {});

  useEffect(() => { loadLatest(); loadHistory(); /* eslint-disable-next-line */ }, []);

  const run = async () => {
    setRunning(true); setError(null); setNotice(null);
    try {
      const res = await fetch("/api/analyst/run?days=30", { method: "POST" });
      const d = await res.json();
      if (!res.ok) {
        setError(d.error || `Run failed (HTTP ${res.status})`);
        return;
      }
      setLatest({
        brief: d.brief, status: d.status, rawResponse: d.rawResponse,
        model: d.model, usage: d.usage, runMs: d.runMs,
        dateRange: d.dateRange, approxSnapshotTokens: d.approxSnapshotTokens,
        createdAt: new Date().toISOString(),
      });
      if (d.saveError) setNotice(d.saveError);
      if (d.sourceErrors?.length) {
        setNotice(n => [
          n, `Some sources were unavailable: ${d.sourceErrors.map(e => `${e.source} (${e.error})`).join("; ")}`,
        ].filter(Boolean).join(" "));
      }
      loadHistory();
    } catch {
      setError("Run failed — the request did not complete");
    } finally {
      setRunning(false);
    }
  };

  const toggleHistory = async (id) => {
    if (openId === id) { setOpenId(null); setOpenRun(null); return; }
    setOpenId(id); setOpenRun(null);
    const d = await fetch(`/api/analyst/history?id=${encodeURIComponent(id)}`)
      .then(r => r.json()).catch(() => null);
    if (d?.analysis) setOpenRun(d.analysis);
  };

  return (
    <div style={{ display: "grid", gap: 20 }}>
      <Card>
        <SectionTitle action={
          <SmallButton onClick={run} variant="primary" disabled={running}>
            {running ? "Analyzing…" : "Run analysis"}
          </SmallButton>
        }>
          Analyst <span style={{ fontSize: 12, fontWeight: 400, color: C.textMuted }}>
            · Claude reads Ads, Search Console and GA4 together
          </span>
        </SectionTitle>

        {running && (
          <div style={{
            border: `1px solid ${C.blueLight}`, background: "#e8f1fb",
            borderRadius: 4, padding: "10px 12px", marginBottom: 14,
            fontSize: 13, color: C.textSecondary,
          }}>
            Building the snapshot from Google, then sending it to Claude. This
            normally takes a minute or two — leaving the tab is fine, the run
            continues on the server and will be in Previous runs when it lands.
          </div>
        )}

        {error && (
          <div style={{ fontSize: 13, color: C.error, marginBottom: 14 }}>
            {error}
          </div>
        )}

        {notice && (
          <div style={{
            border: `1px solid ${C.warning}`, background: "#fff8ec",
            borderRadius: 4, padding: "10px 12px", marginBottom: 14,
            fontSize: 12, color: C.textSecondary,
          }}>{notice}</div>
        )}

        {loading && <div style={{ fontSize: 13, color: C.textMuted }}>Loading…</div>}

        {!loading && !latest && !running && (
          <NotConnected
            title="No analysis yet"
            reason={
              "Run one to have Claude read the last 30 days across Google Ads, Search " +
              "Console and GA4 together, and return findings, diagnoses and prioritized " +
              "recommendations. Nothing is changed in any Google account — the brief is advice."
            }
          />
        )}

        {!loading && latest && (
          <>
            <BriefBody
              brief={latest.brief}
              status={latest.status}
              rawResponse={latest.rawResponse}
            />
            <BriefMeta
              model={latest.model}
              runMs={latest.runMs}
              usage={latest.usage}
              dateRange={latest.dateRange}
              approxSnapshotTokens={latest.approxSnapshotTokens}
              createdAt={latest.createdAt}
            />
          </>
        )}
      </Card>

      {history.length > 0 && (
        <Card>
          <SectionTitle>Previous runs</SectionTitle>
          <div style={{ display: "grid", gap: 6 }}>
            {history.map(h => (
              <div key={h.id}>
                <button
                  onClick={() => toggleHistory(h.id)}
                  style={{
                    display: "flex", alignItems: "center", gap: 10, width: "100%",
                    textAlign: "left", padding: "8px 10px", background: C.bgSurface,
                    border: `1px solid ${openId === h.id ? C.blue : C.border}`,
                    borderRadius: 4, cursor: "pointer",
                    fontFamily: "Roboto, sans-serif", fontSize: 13, color: C.textPrimary,
                  }}
                >
                  <span style={{ color: C.textMuted, fontSize: 11 }}>
                    {openId === h.id ? "▾" : "▸"}
                  </span>
                  <span style={{ flex: 1 }}>{fmtWhen(h.createdAt)}</span>
                  {h.dateRange?.startDate && (
                    <span style={{ fontSize: 11, color: C.textMuted }}>
                      {h.dateRange.startDate} → {h.dateRange.endDate}
                    </span>
                  )}
                  <Badge variant={h.status === "ok" ? "success" : "warning"}>{h.status}</Badge>
                  <span style={{ fontSize: 11, color: C.textMuted, fontFamily: "monospace" }}>
                    {h.model}
                  </span>
                </button>
                {openId === h.id && (
                  <div style={{
                    border: `1px solid ${C.border}`, borderTop: "none",
                    borderRadius: "0 0 4px 4px", padding: 16,
                  }}>
                    {!openRun && (
                      <div style={{ fontSize: 13, color: C.textMuted }}>Loading…</div>
                    )}
                    {openRun && (
                      <>
                        <BriefBody
                          brief={openRun.brief}
                          status={openRun.status}
                          rawResponse={openRun.raw_response}
                        />
                        <BriefMeta
                          model={openRun.model}
                          dateRange={openRun.date_range}
                          createdAt={openRun.created_at}
                        />
                      </>
                    )}
                  </div>
                )}
              </div>
            ))}
          </div>
        </Card>
      )}
    </div>
  );
}

// ── Nav tabs ──────────────────────────────────────────────────────────────────
const TABS = [
  { id: "overview",  label: "Overview"     },
  { id: "analytics", label: "Analytics"    },
  { id: "ads",       label: "Ads"          },
  { id: "seo",       label: "SEO"          },
  { id: "ab",        label: "A/B Tests"    },
  { id: "copy",      label: "AI Copy"      },
  { id: "blog",      label: "Blog & Social"},
  { id: "hero",      label: "Hero Slides"  },
  { id: "leads",     label: "Leads"        },
  { id: "analyst",   label: "Analyst"      },
  { id: "aivis",     label: "AI Visibility"},
  { id: "approvals", label: "Approvals"    },
];

// ── Main App ──────────────────────────────────────────────────────────────────
export default function App() {
  // Deep link: /admin?tab=blog&edit=<slug> (used by the AI Visibility gap
  // panel's "Open draft"). This component renders client-only (ssr:false), so
  // window exists on first render.
  const [tab, setTab] = useState(() => {
    try {
      const t = new URLSearchParams(window.location.search).get("tab");
      return t && TABS.some(x => x.id === t) ? t : "overview";
    } catch { return "overview"; }
  });

  // Live stats from Supabase via admin-stats API
  const [stats, setStats] = useState({
    visitors:       { value: "—", delta: "loading…" },
    trials:         { value: "—", delta: "loading…" },
    conversionRate: { value: "—", delta: "loading…" },
    activeDealers:  { value: "—", delta: "loading…" },
  });
  const [statsLoaded, setStatsLoaded] = useState(false);

  // GA4 (when Google is connected) is the better answer for site-wide traffic:
  // the first-party hero_impression event fires only on the homepage and /lp
  // pages, so it undercounts everything else (blog, pricing, legal). Trial
  // Signups stay first-party either way — marketing_leads is the authoritative
  // record of a signup, not a GA4 conversion event.
  const [ga4, setGa4] = useState(null);
  useEffect(() => {
    fetch("/api/admin-stats")
      .then(r => r.json())
      .then(data => { setStats(data); setStatsLoaded(true); })
      .catch(() => setStatsLoaded(true));
    fetch("/api/google/analytics?days=30")
      .then(r => r.json())
      .then(d => { if (d?.connected && d.data) setGa4(d.data); })
      .catch(() => {});
  }, []);

  const ga4Live = !!ga4;
  const ga4ConvRate = ga4Live && ga4.sessions > 0
    ? ((ga4.funnel?.signups ?? 0) / ga4.sessions) * 100
    : null;

  const statCards = [
    ga4Live
      ? { label: "Monthly Visitors", value: (ga4.sessions ?? 0).toLocaleString(),
          delta: `${(ga4.totalUsers ?? 0).toLocaleString()} users · GA4`, color: C.success }
      : { label: "Monthly Visitors",  ...stats.visitors,       color: C.success },
    { label: "Trial Signups",     ...stats.trials,          color: C.success },
    ga4ConvRate !== null
      ? { label: "Conversion Rate", value: `${ga4ConvRate.toFixed(1)}%`,
          delta: "signups ÷ GA4 sessions", color: C.success }
      : { label: "Conversion Rate",   ...stats.conversionRate,  color: C.success },
    { label: "Active Dealers",    ...stats.activeDealers,   color: C.blue    },
  ];

  return (
    <div style={{
      fontFamily: "'Roboto', -apple-system, BlinkMacSystemFont, sans-serif",
      background: C.bgApp,
      minHeight: "100vh",
      color: C.textPrimary,
    }}>

      {/* Topbar — navy per DA spec */}
      <div style={{
        background: C.navy,
        height: 52,
        display: "flex", alignItems: "center", justifyContent: "space-between",
        padding: "0 24px",
        position: "sticky", top: 0, zIndex: 10,
      }}>
        <div style={{ display: "flex", alignItems: "center", gap: 12 }}>
          <div style={{
            background: C.orange, color: C.navy,
            fontWeight: 700, fontSize: 11,
            padding: "3px 8px", borderRadius: 4, letterSpacing: "0.08em",
          }}>DA</div>
          <span style={{ fontSize: 14, fontWeight: 500, color: C.textInverse }}>Marketing OS</span>
          <Badge variant="success">Live</Badge>
        </div>

        {/* Nav tabs — orange active state per DA spec */}
        <div style={{ display: "flex", gap: 2 }}>
          {TABS.map(t => (
            <button key={t.id} onClick={() => setTab(t.id)} style={{
              padding: "10px 16px",
              background: tab === t.id ? "rgba(255,165,0,0.15)" : "none",
              borderLeft: tab === t.id ? `3px solid ${C.orange}` : "3px solid transparent",
              borderTop: "none", borderRight: "none", borderBottom: "none",
              color: tab === t.id ? C.orange : "rgba(255,255,255,0.8)",
              fontSize: 14, cursor: "pointer",
              fontFamily: "Roboto, sans-serif",
              transition: "all 0.1s",
            }}>
              {t.label}
            </button>
          ))}
          {/* Reputation Manager — separate route (not an in-SPA tab) */}
          <a href="/reputation" style={{
            padding: "10px 16px",
            background: "none",
            borderLeft: "3px solid transparent",
            color: "rgba(255,255,255,0.8)",
            fontSize: 14, cursor: "pointer",
            fontFamily: "Roboto, sans-serif",
            textDecoration: "none",
            display: "flex", alignItems: "center", gap: 6,
          }}>
            <span aria-hidden>★</span> Reputation
          </a>
        </div>

        <div style={{ fontSize: 12, color: "rgba(255,255,255,0.5)" }}>
          dealeraddendums.com/admin
        </div>
      </div>

      {/* Page content */}
      <div style={{ padding: 24, maxWidth: 1200, margin: "0 auto" }}>

        {/* Overview */}
        {tab === "overview" && (
          <div style={{ display: "grid", gap: 20 }}>
            {/* Stat cards */}
            <div style={{ display: "grid", gridTemplateColumns: "repeat(4, 1fr)", gap: 16 }}>
              {statCards.map((s, i) => (
                <Card key={i} style={{ padding: 16 }}>
                  <div style={{ fontSize: 12, fontWeight: 500, color: C.textMuted, textTransform: "uppercase", marginBottom: 8 }}>
                    {s.label}
                  </div>
                  <div style={{ fontSize: 32, fontWeight: 600, color: C.textPrimary, lineHeight: 1 }}>
                    {s.value}
                  </div>
                  <div style={{ fontSize: 12, color: s.color, marginTop: 6 }}>{s.delta}</div>
                </Card>
              ))}
            </div>
            <div style={{ fontSize: 12, color: "rgba(255,255,255,0.75)", marginTop: -8 }}>
              {ga4Live
                ? "Traffic and conversion rate from Google Analytics 4. Trial signups and active dealers are first-party."
                : "Traffic from first-party events (homepage + landing pages only). Connect Google below for site-wide GA4 numbers."}
            </div>
            <GoogleConnectPanel />
            <AnalystBriefCard onGoToAnalyst={() => setTab("analyst")} />
            <div style={{ display: "grid", gridTemplateColumns: "1fr 1fr", gap: 20 }}>
              <FunnelPanel ga4={ga4} />
              <LeadsPanel />
            </div>
          </div>
        )}

        {tab === "analytics" && <AnalyticsPanel />}
        {tab === "ads"       && <AdsPanel />}
        {tab === "seo"       && <SeoPanel />}
        {tab === "analyst"   && <AnalystPanel />}
        {tab === "aivis"     && <AiVisibilityPanel />}
        {tab === "approvals" && <ApprovalsPanel />}
        {tab === "hero"      && <HeroSlidesAdmin />}

        {tab === "ab" && (
          <div style={{ display: "grid", gap: 20 }}>
            <ABPanel />
            <FunnelPanel />
          </div>
        )}

        {tab === "copy" && (
          <div style={{ display: "grid", gap: 20 }}>
            <CopyGenerator />
            <AnalystBriefCard onGoToAnalyst={() => setTab("analyst")} />
          </div>
        )}

        {tab === "blog" && (
          <div style={{ display: "grid", gap: 20 }}>
            <BlogGenerator />
            {/* minmax(0,1fr): a wide Blog Queue row (title + 5 buttons) must
                truncate inside its column, not push the Social Queue off-screen
                (grid items' default min-width:auto). */}
            <div style={{ display: "grid", gridTemplateColumns: "minmax(0,1fr) minmax(0,1fr)", gap: 20 }}>
              <BlogQueue />
              <SocialQueue />
            </div>
          </div>
        )}

        {tab === "leads" && (
          <div style={{ display: "grid", gap: 20 }}>
            <LeadsPanel />
            <AnalystBriefCard onGoToAnalyst={() => setTab("analyst")} />
          </div>
        )}
      </div>

      <div style={{ textAlign: "center", padding: 24, fontSize: 12, color: "rgba(255,255,255,0.4)" }}>
        DealerAddendums Marketing OS · Self-hosted on EC2 · Powered by Claude AI
      </div>
    </div>
  );
}
