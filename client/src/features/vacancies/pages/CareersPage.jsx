import { useMemo, useState } from "react";
import { Link, useSearchParams } from "react-router";
import { Bookmark, BookmarkCheck, Search, SlidersHorizontal, X } from "lucide-react";
import { useActiveVacancies } from "../hooks/useVacancies";
import QueryState from "@/shared/components/QueryState";
import SubjectAvatar from "@/shared/components/ui/SubjectAvatar";
import { useSavedJobs } from "@/shared/hooks/useLocalSet";
import { useSeo } from "@/shared/seo/useSeo";
import { breadcrumbSchema, itemListSchema } from "@/shared/seo/schema";
import { POPULAR_SUBJECTS } from "@/shared/constants/options";
import { TRACKS, timeAgo, vacancyTrack } from "@/shared/utils/subject";
import { useIncremental } from "@/shared/hooks/useListWindow";
import { LoadMore } from "@/shared/components/ui/Pager";

const CRUMBS = [{ name: "Home", path: "/" }, { name: "Careers", path: "/careers" }];
const FILTER_KEYS = ["level", "subject", "city"];
const payOf = (v) => parseFloat(String(v.salary_range || "").match(/\d+(\.\d+)?/)?.[0] || 0);

export function JobRow({ vacancy, saved, onToggle }) {
  return (
    <article className="job-row">
      <SubjectAvatar subject={vacancy.subject} />
      <div style={{ display: "flex", flexDirection: "column", gap: 8, minWidth: 0 }}>
        <span style={{ display: "flex", flexDirection: "column", gap: 3 }}>
          <span className="meta">{[vacancy.institute_name, timeAgo(vacancy.created_at)].filter(Boolean).join(" · ")}</span>
          <Link to={`/careers/${vacancy.id}`} className="title">{vacancy.title}</Link>
        </span>
        <span style={{ display: "flex", flexWrap: "wrap", gap: 6 }}>
          {vacancy.city && <span className="tag">{vacancy.city}</span>}
          {vacancy.min_experience && <span className="tag">{vacancy.min_experience}</span>}
          {vacancy.type && <span className="tag">{vacancy.type}</span>}
          {vacancy.urgency === "Urgent" && <span className="tag tag-red">Urgent</span>}
          {vacancy.urgency === "High" && <span className="tag tag-amber">High priority</span>}
        </span>
      </div>
      <div className="side">
        {onToggle && (
          <button type="button" className="save-btn" aria-pressed={saved} aria-label={saved ? "Remove from saved" : "Save job"} onClick={onToggle}>
            {saved ? <BookmarkCheck size={15} /> : <Bookmark size={15} />}
          </button>
        )}
        <span className="salary">{vacancy.salary_range || "Negotiable"}</span>
      </div>
    </article>
  );
}

/** Public job board at /careers. Filters live in the URL so results can be shared. */
export default function CareersPage() {
  const [params, setParams] = useSearchParams();
  const [q, setQ] = useState(params.get("search") || "");
  const [sort, setSort] = useState("new");
  const [sheet, setSheet] = useState(false);
  const saved = useSavedJobs();
  const filters = { level: params.get("level") || "", subject: params.get("subject") || "", city: params.get("city") || "" };

  // shortcut: loads every active vacancy and filters in the browser so each option can show a live count; move to server facets past a few thousand rows
  const query = useActiveVacancies({});
  const all = useMemo(() => (query.data || []).map((v) => ({ ...v, level: vacancyTrack(v) })), [query.data]);
  const cities = useMemo(() => [...new Set(all.map((v) => v.city).filter(Boolean))].sort(), [all]);
  const subjects = useMemo(() => [...new Set([...POPULAR_SUBJECTS, ...all.map((v) => v.subject).filter(Boolean)])], [all]);

  const matches = (v, except) =>
    FILTER_KEYS.every((k) => k === except || !filters[k] || String(v[k]).toLowerCase() === filters[k].toLowerCase());
  const needle = q.trim().toLowerCase();
  let results = all.filter((v) => matches(v) && (!needle || `${v.title} ${v.institute_name} ${v.subject}`.toLowerCase().includes(needle)));
  results = sort === "pay" ? [...results].sort((a, b) => payOf(b) - payOf(a)) : [...results].sort((a, b) => new Date(b.created_at) - new Date(a.created_at));

  const shown = useIncremental(results, 20, `${sort}|${needle}|${filters.level}|${filters.subject}|${filters.city}`);

  const groups = [
    ["level", "Track", TRACKS],
    ["subject", "Subject", subjects],
    ["city", "City", cities],
  ].map(([key, label, list]) => ({
    key,
    label,
    opts: ["", ...list].map((val) => ({
      val,
      label: val || "All",
      n: all.filter((v) => matches(v, key) && (!val || String(v[key]).toLowerCase() === val.toLowerCase())).length,
    })),
  }));

  const active = FILTER_KEYS.filter((k) => filters[k]);
  const countLabel = `${results.length} ${results.length === 1 ? "vacancy" : "vacancies"}`;

  useSeo({
    title: filters.subject ? `${filters.subject} Teaching Jobs${filters.city ? ` in ${filters.city}` : ""}` : "Teaching Jobs & Faculty Vacancies in India",
    description:
      "Browse IIT-JEE, NEET, Foundation and school teaching vacancies from coaching institutes across Kota, Delhi NCR, Bangalore and India. Filter by track, subject and city.",
    path: "/careers",
    jsonLd: [breadcrumbSchema(CRUMBS), itemListSchema("Teaching vacancies", results.map((v) => ({ name: v.title, path: `/careers/${v.id}` })))],
  });

  const setParam = (key, value) => {
    const next = new URLSearchParams(params);
    value ? next.set(key, value) : next.delete(key);
    setParams(next, { replace: true });
  };
  const clear = () => {
    setQ("");
    setParams({}, { replace: true });
  };

  return (
    <div>
      <section className="fk-container" style={{ paddingTop: "clamp(40px,6vw,64px)", paddingBottom: 24, display: "flex", flexDirection: "column", gap: 20 }}>
        <div style={{ display: "flex", flexWrap: "wrap", justifyContent: "space-between", alignItems: "flex-end", gap: 16 }}>
          <div style={{ display: "flex", flexDirection: "column", gap: 8 }}>
            <span className="kicker">Vacancies</span>
            <h1 className="page-title">Teaching jobs across India</h1>
          </div>
          <div className="segmented" role="tablist" aria-label="Sort">
            {[["new", "Newest"], ["pay", "Highest pay"]].map(([k, label]) => (
              <button key={k} type="button" role="tab" aria-selected={sort === k} onClick={() => setSort(k)}>{label}</button>
            ))}
          </div>
        </div>

        <div style={{ display: "flex", gap: 8, flexWrap: "wrap" }} role="search">
          <label className="search-field">
            <Search size={16} aria-hidden="true" />
            <input
              type="search"
              value={q}
              placeholder="Search by role, subject or institute"
              aria-label="Search vacancies"
              onChange={(e) => {
                setQ(e.target.value);
                setParam("search", e.target.value.trim());
              }}
            />
          </label>
          <button type="button" className="btn btn-outline min-[900px]:!hidden" style={{ height: 48, borderRadius: 12 }} onClick={() => setSheet(true)}>
            <SlidersHorizontal size={16} aria-hidden="true" /> Filters
            {active.length > 0 && <span style={{ background: "var(--color-brand-green)", color: "#fff", borderRadius: 999, fontSize: 11, padding: "1px 7px" }}>{active.length}</span>}
          </button>
        </div>

        {active.length > 0 && (
          <div style={{ display: "flex", flexWrap: "wrap", gap: 6, alignItems: "center" }}>
            {active.map((k) => (
              <button key={k} type="button" className="chip chip-brand" onClick={() => setParam(k, "")} aria-label={`Remove ${filters[k]}`}>
                {filters[k]} <X size={12} aria-hidden="true" />
              </button>
            ))}
            <button type="button" onClick={clear} style={{ border: 0, background: "transparent", color: "var(--text-muted)", fontSize: 12.5, fontWeight: 500, cursor: "pointer", padding: "4px 6px" }}>
              Clear all
            </button>
          </div>
        )}
      </section>

      <section className="fk-container" style={{ paddingBottom: 96, display: "flex", gap: 32, alignItems: "flex-start" }}>
        <aside className="filter-card sticky-aside max-[899px]:!hidden" style={{ width: 232, flexShrink: 0 }} aria-label="Filters">
          {groups.map((g) => (
            <div key={g.key} className="filter-group">
              <span className="filter-group-label">{g.label}</span>
              {g.opts.map((o) => (
                <button key={o.label} type="button" className="filter-opt" aria-pressed={filters[g.key] === o.val} onClick={() => setParam(g.key, o.val)}>
                  <span>{o.label}</span><span className="count">{o.n}</span>
                </button>
              ))}
            </div>
          ))}
        </aside>

        <div style={{ flex: 1, minWidth: 0, display: "flex", flexDirection: "column", gap: 10 }}>
          {!query.isLoading && !query.isError && <div className="results-count"><span>{countLabel}</span></div>}
          <QueryState query={query} loadingLabel="Loading vacancies" skeleton="list">
            {shown.visible.map((v) => (
              <JobRow key={v.id} vacancy={v} saved={saved.has(v.id)} onToggle={() => saved.toggle(v.id)} />
            ))}
            <LoadMore {...shown} label="vacancies" />
            {results.length === 0 && (
              <div className="empty-state-card">
                <h3>{all.length ? "No vacancies match" : "No open vacancies right now"}</h3>
                <p>{all.length ? "Try another city or subject." : "New openings appear here when institutes post them. A complete profile lets you apply as soon as one opens."}</p>
                {all.length ? (
                  <button type="button" className="btn btn-outline btn-sm" onClick={clear}>Clear filters</button>
                ) : (
                  <Link to="/auth?mode=signup&role=teacher" className="btn btn-outline btn-sm">Create a teacher profile</Link>
                )}
              </div>
            )}
          </QueryState>
        </div>
      </section>

      {sheet && (
        <>
          <div className="sheet-backdrop" onClick={() => setSheet(false)} />
          <div className="sheet" role="dialog" aria-modal="true" aria-label="Filters">
            <span className="sheet-handle" />
            <div style={{ display: "flex", justifyContent: "space-between", alignItems: "center" }}>
              <span style={{ fontSize: 17, fontWeight: 600 }}>Filters</span>
              <button type="button" onClick={clear} style={{ border: 0, background: "transparent", fontSize: 14, fontWeight: 500, color: "var(--text-muted)", cursor: "pointer", minHeight: 44 }}>Reset</button>
            </div>
            {groups.map((g) => (
              <div key={g.key} style={{ display: "flex", flexDirection: "column", gap: 8 }}>
                <span style={{ fontSize: 12.5, fontWeight: 500, color: "var(--text-muted)" }}>{g.label}</span>
                <div style={{ display: "flex", flexWrap: "wrap", gap: 6 }}>
                  {g.opts.map((o) => (
                    <button key={o.label} type="button" className="chip" aria-pressed={filters[g.key] === o.val} onClick={() => setParam(g.key, o.val)}>{o.label}</button>
                  ))}
                </div>
              </div>
            ))}
            <button type="button" className="btn btn-black" style={{ minHeight: 50, borderRadius: 12, fontSize: 15 }} onClick={() => setSheet(false)}>
              Show {countLabel}
            </button>
          </div>
        </>
      )}
    </div>
  );
}
