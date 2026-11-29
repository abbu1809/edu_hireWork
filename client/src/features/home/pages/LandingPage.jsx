import { useMemo, useState } from "react";
import { Link, useNavigate } from "react-router";
import { Bookmark, BookmarkCheck, Check, Search } from "lucide-react";
import { useActiveVacancies } from "@/features/vacancies/hooks/useVacancies";
import SubjectAvatar from "@/shared/components/ui/SubjectAvatar";
import { useSavedJobs } from "@/shared/hooks/useLocalSet";
import { useSeo } from "@/shared/seo/useSeo";
import { websiteSchema } from "@/shared/seo/schema";
import { SUBJECTS } from "@/shared/constants/options";
import { TRACKS, timeAgo, vacancyTrack } from "@/shared/utils/subject";

const TRENDING = [
  ["Physics · Kota", { subject: "Physics", city: "Kota" }],
  ["NEET Chemistry", { subject: "Chemistry", level: "NEET" }],
  ["JEE Maths", { subject: "Mathematics", level: "IIT-JEE" }],
  ["Biology", { subject: "Biology" }],
];

const MARQUEE = ["Kota", "Delhi NCR", "Bangalore", "Hyderabad", "Jaipur", "Pune", "Patna", "IIT-JEE Physics", "NEET Biology", "JEE Mathematics", "Organic Chemistry", "Foundation VIII–X"];

// Illustrations of the product's pipeline board (not records).
const BOARD = [
  { name: "New", dot: "#A1A1AA", cards: [["Physics", "9 yrs · Kota"], ["Chemistry", "6 yrs · Delhi"]] },
  { name: "Demo round", dot: "#F59E0B", cards: [["Biology", "4 yrs · Jaipur"], ["Maths", "11 yrs · Hyd"]] },
  { name: "Interview", dot: "#3B82F6", cards: [["Foundation", "3 yrs · Blr"]] },
  { name: "Offer", dot: "#10B981", cards: [["English", "7 yrs · Pune"]] },
];

const KYC = [
  ["Government ID", "Verified", true],
  ["Qualification", "Verified", true],
  ["Demo lecture", "In review", false],
];

const toQuery = (obj) => new URLSearchParams(Object.entries(obj).filter(([, v]) => v)).toString();

function JobCard({ vacancy, saved, onToggle }) {
  return (
    <article className="job-card">
      <div style={{ display: "flex", justifyContent: "space-between", gap: 10 }}>
        <SubjectAvatar subject={vacancy.subject} size={38} radius={10} />
        <button type="button" className="save-btn" style={{ width: 34, height: 34 }} aria-pressed={saved} aria-label={saved ? "Remove from saved" : "Save job"} onClick={onToggle}>
          {saved ? <BookmarkCheck size={15} /> : <Bookmark size={15} />}
        </button>
      </div>
      <Link to={`/careers/${vacancy.id}`} style={{ display: "flex", flexDirection: "column", gap: 4, color: "var(--text-primary)" }}>
        <span style={{ fontSize: 12.5, color: "var(--text-muted)" }}>{vacancy.institute_name}</span>
        <span style={{ fontSize: 15.5, fontWeight: 600, letterSpacing: "-0.01em", lineHeight: 1.3 }}>{vacancy.title}</span>
      </Link>
      <div style={{ display: "flex", flexWrap: "wrap", gap: 6 }}>
        {vacancy.city && <span className="tag">{vacancy.city}</span>}
        {vacancy.min_experience && <span className="tag">{vacancy.min_experience}</span>}
        {vacancy.subject && <span className="tag">{vacancy.subject}</span>}
      </div>
      <div className="foot">
        <span className="salary">{vacancy.salary_range || "Negotiable"}</span>
        <span style={{ color: "var(--text-faint)" }}>{timeAgo(vacancy.created_at)}</span>
      </div>
    </article>
  );
}

export default function LandingPage() {
  const navigate = useNavigate();
  const [track, setTrack] = useState("All");
  const saved = useSavedJobs();

  useSeo({
    title: "JEE, NEET & school faculty hiring in India",
    description:
      "Hire KYC-verified IIT-JEE, NEET, Foundation and K-12 faculty, or find your next teaching role. Watch a demo lecture before the first call.",
    path: "/",
    jsonLd: [websiteSchema()],
  });

  const query = useActiveVacancies({});
  const vacancies = query.data || [];
  const cities = useMemo(() => [...new Set(vacancies.map((v) => v.city).filter(Boolean))].sort(), [vacancies]);
  const withTrack = useMemo(() => vacancies.map((v) => ({ ...v, track: vacancyTrack(v) })), [vacancies]);
  const tracks = ["All", ...TRACKS].map((t) => ({ label: t, n: withTrack.filter((v) => t === "All" || v.track === t).length }));
  const filtered = withTrack.filter((v) => track === "All" || v.track === track);

  const search = (e) => {
    e.preventDefault();
    const f = new FormData(e.currentTarget);
    const qs = toQuery({ search: String(f.get("q") || "").trim(), city: f.get("city"), subject: f.get("subject") });
    navigate(`/careers${qs ? `?${qs}` : ""}`);
  };

  return (
    <div style={{ overflowX: "hidden" }}>
      {/* Hero */}
      <section className="home-hero" aria-labelledby="hero-title">
        <div className="dot-grid" />
        <div className="brand-glow" />

        <div className="home-hero-copy">
          <Link to="/faculty" className="announce-pill">
            <span className="mini">Verified</span>
            Every faculty profile is KYC-checked
            <span className="arrow">→</span>
          </Link>
          <h1 id="hero-title" className="gradient-title">
            Empowering educators.
            <br />
            Strengthening institutions.
          </h1>
          <p className="lead">
            Hire verified IIT-JEE, NEET, Foundation and K-12 faculty, or find your next teaching role. Watch a demo lecture before the first call.
          </p>

          <form className="hero-search" onSubmit={search} role="search">
            <label className="q">
              <Search size={16} aria-hidden="true" />
              <input name="q" placeholder="Search roles, subjects or institutes" aria-label="Search roles, subjects or institutes" />
              <span className="kbd max-[520px]:hidden" aria-hidden="true">⌘K</span>
            </label>
            <label className="sel">
              <span className="sr-only">City</span>
              <select name="city" className="input-select" defaultValue="">
                <option value="">All cities</option>
                {cities.map((c) => <option key={c} value={c}>{c}</option>)}
              </select>
            </label>
            <label className="sel">
              <span className="sr-only">Subject</span>
              <select name="subject" className="input-select" defaultValue="">
                <option value="">All subjects</option>
                {SUBJECTS.map((s) => <option key={s} value={s}>{s}</option>)}
              </select>
            </label>
            <button type="submit" className="btn btn-primary">Search</button>
          </form>

          <div className="trending">
            <span>Trending:</span>
            {TRENDING.map(([label, q]) => (
              <Link key={label} to={`/careers?${toQuery(q)}`}>{label}</Link>
            ))}
          </div>
        </div>

        {/* Product preview: the live careers board */}
        <div className="preview-frame">
          <div className="preview-outer">
            <div className="preview-window">
              <div className="preview-chrome">
                <span className="dot" /><span className="dot" /><span className="dot" />
                <span className="url">facultykart.in/careers</span>
              </div>
              <div className="preview-body">
                <div className="preview-side max-[899px]:!hidden">
                  <span className="lbl">Track</span>
                  {tracks.map((t) => (
                    <button key={t.label} type="button" aria-pressed={track === t.label} onClick={() => setTrack(t.label)}>
                      <span>{t.label}</span><span className="count">{t.n}</span>
                    </button>
                  ))}
                </div>
                <div className="preview-main">
                  <div className="preview-toolbar">
                    <div className="segmented" role="tablist" aria-label="Track">
                      {tracks.map((t) => (
                        <button key={t.label} type="button" role="tab" aria-selected={track === t.label} onClick={() => setTrack(t.label)}>{t.label}</button>
                      ))}
                    </div>
                    <span className="live">{filtered.length} open</span>
                  </div>
                  {filtered.slice(0, 5).map((v) => (
                    <Link key={v.id} to={`/careers/${v.id}`} className="preview-row">
                      <SubjectAvatar subject={v.subject} size={36} radius={9} />
                      <span style={{ display: "flex", flexDirection: "column", gap: 3, minWidth: 0 }}>
                        <span className="t">{v.title}</span>
                        <span className="m">{[v.city, v.min_experience, v.type].filter(Boolean).join(" · ")}</span>
                      </span>
                      <span className="r">
                        {v.urgency === "Urgent" && <span className="tag tag-red max-[520px]:!hidden">Urgent</span>}
                        <span className="salary" style={{ fontSize: 12, color: "var(--text-tertiary)" }}>{v.salary_range}</span>
                      </span>
                    </Link>
                  ))}
                  {!query.isLoading && filtered.length === 0 && (
                    <div className="preview-empty">
                      <div style={{ display: "flex", flexDirection: "column", gap: 8, alignItems: "center" }}>
                        <span style={{ fontWeight: 500, color: "var(--text-primary)" }}>No open vacancies{track !== "All" ? ` in ${track}` : ""} yet</span>
                        <span>New openings appear here as soon as institutes post them.</span>
                      </div>
                    </div>
                  )}
                </div>
              </div>
            </div>
          </div>
          <div className="preview-fade" />
        </div>
      </section>

      {/* Marquee */}
      <section style={{ padding: "40px 0 8px" }}>
        <p style={{ margin: "0 0 18px", textAlign: "center", fontSize: 13, color: "var(--text-faint)" }}>Faculty and vacancies across India's coaching hubs</p>
        <div className="marquee-mask" aria-hidden="true">
          <div className="marquee-track">
            {[...MARQUEE, ...MARQUEE].map((x, i) => <span key={i}>{x}</span>)}
          </div>
        </div>
      </section>

      {/* How hiring works */}
      <section className="home-section" style={{ display: "flex", flexDirection: "column", gap: 40 }}>
        <div style={{ display: "flex", flexDirection: "column", gap: 12, maxWidth: 620 }}>
          <span className="kicker">How hiring works</span>
          <h2 className="section-title">From vacancy to offer without an agency in between.</h2>
        </div>
        <div className="bento">
          <div className="bento-tile wide">
            <div className="head" style={{ padding: "24px 24px 0" }}>
              <strong>Applicant pipeline</strong>
              <span>Move candidates from shortlist to offer in one board.</span>
            </div>
            <div className="kanban-mini" aria-hidden="true">
              {BOARD.map((col) => (
                <div key={col.name} style={{ display: "flex", flexDirection: "column", gap: 8 }}>
                  <span className="kanban-col-head"><span className="sq" style={{ background: col.dot }} />{col.name}<span className="n">{col.cards.length}</span></span>
                  {col.cards.map(([s, e]) => (
                    <div key={s} className="mini-card">
                      <span className="av">{s.slice(0, 2).toUpperCase()}</span>
                      <span style={{ display: "flex", flexDirection: "column", minWidth: 0 }}>
                        <span style={{ fontSize: 12, fontWeight: 500 }}>{s}</span>
                        <span style={{ fontSize: 11, color: "var(--text-faint)" }}>{e}</span>
                      </span>
                    </div>
                  ))}
                </div>
              ))}
            </div>
          </div>

          <div className="bento-tile" style={{ padding: 24, gap: 20 }}>
            <div className="head">
              <strong>KYC-verified profiles</strong>
              <span>Identity and credentials checked before a profile goes live.</span>
            </div>
            <div style={{ marginTop: "auto", border: "1px solid var(--border-color)", borderRadius: 12, background: "#fff", padding: 14, display: "flex", flexDirection: "column", gap: 10 }}>
              {KYC.map(([label, state, ok]) => (
                <div key={label} style={{ display: "flex", alignItems: "center", justifyContent: "space-between", gap: 8, fontSize: 13 }}>
                  <span style={{ display: "flex", alignItems: "center", gap: 8, color: "var(--text-tertiary)" }}>
                    <span style={{ width: 16, height: 16, borderRadius: "50%", background: ok ? "#10B981" : "#F59E0B", color: "#fff", display: "grid", placeItems: "center", fontSize: 10 }}>
                      {ok ? <Check size={10} strokeWidth={3} /> : "·"}
                    </span>
                    {label}
                  </span>
                  <span style={{ fontSize: 12, color: ok ? "#047857" : "#B45309" }}>{state}</span>
                </div>
              ))}
            </div>
          </div>

          <div className="bento-tile" style={{ padding: 24, gap: 20 }}>
            <div className="head">
              <strong>Whiteboard demo rounds</strong>
              <span>See how a teacher explains a concept before you interview.</span>
            </div>
            <div style={{ marginTop: "auto", position: "relative", aspectRatio: "16 / 10", borderRadius: 12, overflow: "hidden", border: "1px solid var(--border-color)", background: "#18181B" }}>
              <svg viewBox="0 0 320 200" width="100%" height="100%" aria-hidden="true" style={{ display: "block" }}>
                <g fill="none" stroke="#E4E4E7" strokeWidth="1.6" strokeLinecap="round" opacity="0.85">
                  <circle cx="110" cy="96" r="44" />
                  <path d="M110 96 L150 70" />
                  <path d="M150 70 L176 110" stroke="#6EE7B7" />
                  <path d="M170 102 L176 110 L166 112" stroke="#6EE7B7" />
                  <path d="M82 52 A58 58 0 0 1 150 44" />
                  <path d="M144 38 L150 44 L142 48" />
                </g>
                <g fill="#E4E4E7" fontFamily="Geist Mono, monospace" fontSize="13" opacity="0.9">
                  <text x="200" y="70">τ = r × F</text>
                  <text x="200" y="96">τ = I·α</text>
                  <text x="200" y="122" fill="#6EE7B7">L = I·ω</text>
                </g>
              </svg>
              <span className="mono" style={{ position: "absolute", left: 10, bottom: 10, fontSize: 11, color: "#fff", background: "rgba(0,0,0,0.55)", borderRadius: 6, padding: "3px 8px" }}>
                Rotational dynamics · 18:04
              </span>
            </div>
          </div>

          <div className="bento-tile wide" style={{ padding: 24, display: "grid", gridTemplateColumns: "repeat(auto-fit, minmax(min(100%, 260px), 1fr))", gap: 24, alignItems: "center" }}>
            <div className="head">
              <strong>Direct hiring</strong>
              <span>Institutes and teachers talk to each other. Contact details unlock when both sides agree.</span>
            </div>
            <div style={{ display: "flex", flexDirection: "column", gap: 8 }} aria-hidden="true">
              <div className="chat-in">Your demo on torque was excellent. Free for a call Thursday?</div>
              <div className="chat-out">Yes, 11 AM works. Sharing my number now.</div>
              <span style={{ alignSelf: "flex-end", fontSize: 11, color: "var(--text-faint)" }}>Contact shared · Seen</span>
            </div>
          </div>
        </div>
      </section>

      {/* For teachers + featured jobs */}
      <section className="home-section" style={{ display: "grid", gridTemplateColumns: "repeat(auto-fit, minmax(min(100%, 320px), 1fr))", gap: 40 }}>
        <div style={{ display: "flex", flexDirection: "column", gap: 14 }}>
          <span className="kicker">For teachers</span>
          <h2 className="section-title">Find your dream teaching job</h2>
          <p style={{ fontSize: 15.5, lineHeight: 1.6, color: "var(--text-muted)", maxWidth: 380 }}>
            One verified profile and a demo lecture. Apply to coaching institutes and schools and track every application.
          </p>
          <div style={{ display: "flex", gap: 8, flexWrap: "wrap", marginTop: 6 }}>
            <Link to="/careers" className="btn btn-black">Browse all vacancies</Link>
            <Link to="/auth?mode=signup&role=teacher" className="btn btn-outline">Create profile</Link>
          </div>
        </div>
        <div className="wide" style={{ display: "grid", gridTemplateColumns: "repeat(auto-fill, minmax(min(100%, 300px), 1fr))", gap: 12, minWidth: 0 }}>
          {vacancies.slice(0, 4).map((v) => (
            <JobCard key={v.id} vacancy={v} saved={saved.has(v.id)} onToggle={() => saved.toggle(v.id)} />
          ))}
          {!query.isLoading && vacancies.length === 0 && (
            <div className="empty-state-card" style={{ gridColumn: "1 / -1" }}>
              <h3>No open vacancies right now</h3>
              <p>New openings appear here when institutes post them. A complete profile lets you apply as soon as one opens.</p>
              <Link to="/auth?mode=signup&role=teacher" className="btn btn-outline btn-sm">Create profile</Link>
            </div>
          )}
        </div>
      </section>

      {/* Institutions CTA */}
      <section style={{ maxWidth: 1120, margin: "0 auto", padding: "clamp(72px,10vw,128px) 20px" }}>
        <div className="dark-panel" style={{ padding: "clamp(32px,6vw,64px)", display: "grid", gridTemplateColumns: "repeat(auto-fit, minmax(min(100%, 320px), 1fr))", gap: 32, alignItems: "end" }}>
          <div style={{ display: "flex", flexDirection: "column", gap: 14 }}>
            <span className="kicker">For institutions</span>
            <h2 style={{ margin: 0, fontWeight: 600, fontSize: "clamp(30px,4.4vw,48px)", lineHeight: 1.05, letterSpacing: "-0.04em", textWrap: "balance" }}>
              Hire faculty you've already seen teach.
            </h2>
          </div>
          <div style={{ display: "flex", flexDirection: "column", gap: 18 }}>
            <p style={{ margin: 0, fontSize: 15.5, lineHeight: 1.6 }}>
              Post a vacancy, review demo lectures from verified faculty and manage the whole pipeline in one place.
            </p>
            <div style={{ display: "flex", gap: 8, flexWrap: "wrap" }}>
              <Link to="/auth?mode=signup&role=institute" className="btn btn-white">Post a vacancy</Link>
              <Link to="/faculty" className="btn btn-white-outline">Browse faculty</Link>
            </div>
          </div>
        </div>
      </section>
    </div>
  );
}
