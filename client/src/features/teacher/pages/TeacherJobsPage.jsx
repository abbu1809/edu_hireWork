import { useState } from "react";
import { Link } from "react-router";
import { Search, X } from "lucide-react";
import { useAuth } from "@/features/auth/hooks/useAuth";
import { useActiveVacancies } from "@/features/vacancies/hooks/useVacancies";
import { JobRow } from "@/features/vacancies/pages/CareersPage";
import { RailCard, SectionHead, UpcomingDemosCard } from "../components/TeacherRail";
import ProfileCompletionCard from "@/shared/components/ProfileCompletionCard";
import QueryState from "@/shared/components/QueryState";
import { useSavedJobs } from "@/shared/hooks/useLocalSet";
import { useDocumentTitle } from "@/shared/hooks/useDocumentTitle";
import { POPULAR_SUBJECTS } from "@/shared/constants/options";
import { useIncremental } from "@/shared/hooks/useListWindow";
import { LoadMore } from "@/shared/components/ui/Pager";

/** Saved vacancy cards with a Remove action (v3 "Saved jobs" tab). */
export function SavedJobsGrid({ jobs, onRemove }) {
  if (!jobs.length) {
    return (
      <div className="empty-state-card">
        <h3>No saved vacancies</h3>
        <Link to="/careers" className="link-brand" style={{ fontSize: 13.5 }}>Browse vacancies →</Link>
      </div>
    );
  }
  return (
    <div style={{ display: "grid", gridTemplateColumns: "repeat(auto-fill, minmax(min(100%, 280px), 1fr))", gap: 10 }}>
      {jobs.map((j) => (
        <div key={j.id} style={{ border: "1px solid var(--border-color)", borderRadius: 14, padding: 14, display: "flex", flexDirection: "column", gap: 10 }}>
          <Link to={`/careers/${j.id}`} style={{ display: "flex", flexDirection: "column", gap: 3, color: "var(--text-primary)" }}>
            <span style={{ fontSize: 12.5, color: "var(--text-muted)" }}>{[j.institute_name, j.city].filter(Boolean).join(" · ")}</span>
            <span style={{ fontSize: 14.5, fontWeight: 600, lineHeight: 1.3 }}>{j.title}</span>
          </Link>
          <div style={{ display: "flex", justifyContent: "space-between", alignItems: "center", paddingTop: 10, borderTop: "1px dashed var(--border-color)" }}>
            <span className="salary" style={{ fontSize: 12 }}>{j.salary_range || "Negotiable"}</span>
            <button type="button" className="btn btn-outline btn-sm" style={{ minHeight: 30, height: 30, borderRadius: 7, fontSize: 12.5 }} onClick={() => onRemove(j.id)}>
              Remove
            </button>
          </div>
        </div>
      ))}
    </div>
  );
}

export default function TeacherJobsPage() {
  useDocumentTitle("Saved & matching jobs");
  const { currentUser } = useAuth();
  const [q, setQ] = useState("");
  const [subject, setSubject] = useState(POPULAR_SUBJECTS.includes(currentUser?.primary_subject) ? currentUser.primary_subject : "");
  const saved = useSavedJobs();
  const query = useActiveVacancies({});
  const all = query.data || [];
  const needle = q.trim().toLowerCase();
  const results = all.filter((v) => (!subject || v.subject === subject) && (!needle || `${v.title} ${v.institute_name} ${v.city}`.toLowerCase().includes(needle)));
  const completion = currentUser?.profile_completion_percent ?? 0;
  const shown = useIncremental(results, 15, `${subject}|${needle}`);

  const savedJobs = all.filter((v) => saved.has(v.id));

  return (
    <div className="dash-rows">
      {(!currentUser?.is_platform_fee_paid || completion < 75) && (
        <div className="span-all">
          <ProfileCompletionCard role="teacher" percent={completion} missingItems={currentUser?.missing_profile_items || []} style={{ marginBottom: 0 }} />
        </div>
      )}

      <div className="dash-cell">
        <div style={{ display: "flex", flexDirection: "column", gap: 10 }}>
          <SectionHead title="Matching vacancies">
            <div className="segmented" role="tablist" aria-label="Subject" style={{ marginLeft: "auto" }}>
              {["", ...POPULAR_SUBJECTS].map((s) => (
                <button key={s || "all"} type="button" role="tab" aria-selected={subject === s} onClick={() => setSubject(s)}>
                  {s || "All"}
                </button>
              ))}
            </div>
          </SectionHead>
          <label className="search-field" style={{ marginTop: -10 }}>
            <Search size={16} aria-hidden="true" />
            <input type="search" value={q} onChange={(e) => setQ(e.target.value)} placeholder="Search by role, institute or city" aria-label="Search vacancies" />
          </label>
          <QueryState query={query} loadingLabel="Loading vacancies" skeleton="list">
            {results.length ? (
              <>
                {shown.visible.map((v) => <JobRow key={v.id} vacancy={v} saved={saved.has(v.id)} onToggle={() => saved.toggle(v.id)} />)}
                <LoadMore {...shown} label="vacancies" />
              </>
            ) : (
              <div className="empty-state-card">
                <h3>No vacancies match</h3>
                <p>Try another subject or clear the search.</p>
              </div>
            )}
          </QueryState>
        </div>
      </div>

      <div className="dash-cell">
        <RailCard title={`Saved jobs${savedJobs.length ? ` · ${savedJobs.length}` : ""}`}>
          {savedJobs.length === 0 ? (
            <span style={{ fontSize: 13.5, color: "var(--text-muted)", lineHeight: 1.5 }}>Tap the bookmark on a vacancy to keep it here.</span>
          ) : (
            <div className="scroll-box" style={{ display: "flex", flexDirection: "column", "--scroll-h": "360px" }}>
              {savedJobs.map((j, i) => (
                <div key={j.id} style={{ display: "flex", justifyContent: "space-between", gap: 10, alignItems: "center", padding: "10px 0", borderTop: i ? "1px solid #F4F4F5" : 0 }}>
                  <Link to={`/careers/${j.id}`} style={{ display: "flex", flexDirection: "column", gap: 2, minWidth: 0, color: "var(--text-primary)" }}>
                    <span style={{ fontSize: 14, fontWeight: 500, whiteSpace: "nowrap", overflow: "hidden", textOverflow: "ellipsis" }}>{j.title}</span>
                    <span style={{ fontSize: 12.5, color: "var(--text-muted)" }}>{[j.institute_name, j.city].filter(Boolean).join(" · ")}</span>
                    <span className="salary" style={{ fontSize: 12 }}>{j.salary_range || "Negotiable"}</span>
                  </Link>
                  <button type="button" className="btn-icon" style={{ width: 30, height: 30 }} aria-label={`Remove ${j.title}`} onClick={() => saved.toggle(j.id)}>
                    <X size={15} />
                  </button>
                </div>
              ))}
            </div>
          )}
        </RailCard>
        <UpcomingDemosCard />
      </div>
    </div>
  );
}
