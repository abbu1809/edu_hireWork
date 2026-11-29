import { useState } from "react";
import { Link, useParams } from "react-router";
import { Bookmark, BookmarkCheck, Check } from "lucide-react";
import { useVacancy } from "../hooks/useVacancies";
import ApplyButton from "../components/ApplyButton";
import LoadingState from "@/shared/components/LoadingState";
import SubjectAvatar from "@/shared/components/ui/SubjectAvatar";
import { useSavedJobs } from "@/shared/hooks/useLocalSet";
import { useSeo } from "@/shared/seo/useSeo";
import { breadcrumbSchema, jobPostingSchema } from "@/shared/seo/schema";
import { timeAgo, vacancyTrack } from "@/shared/utils/subject";

export default function VacancyDetailPage() {
  const { id } = useParams();
  const { data: vacancy, isLoading, isError } = useVacancy(id);
  const [done, setDone] = useState(false);
  const saved = useSavedJobs();
  const crumbs = [{ name: "Home", path: "/" }, { name: "Careers", path: "/careers" }, { name: vacancy?.title || "Vacancy" }];

  useSeo({
    title: vacancy ? `${vacancy.title} — ${vacancy.institute_name}, ${vacancy.city}` : "Vacancy",
    description: vacancy
      ? vacancy.description || `${vacancy.subject} teaching vacancy at ${vacancy.institute_name}, ${vacancy.city}. Salary ${vacancy.salary_range}. Apply free on FacultyKart.`
      : undefined,
    path: `/careers/${id}`,
    noindex: isError,
    jsonLd: vacancy ? [jobPostingSchema(vacancy), breadcrumbSchema(crumbs)] : null,
  });

  if (isLoading) return <LoadingState label="Opening vacancy" />;

  if (isError || !vacancy) {
    return (
      <div className="fk-container" style={{ maxWidth: 640, padding: "80px 20px" }}>
        <div className="empty-state-card">
          <h3>Vacancy not found</h3>
          <p>This vacancy is no longer available. It may have been filled or closed by the institute.</p>
          <Link to="/careers" className="btn btn-outline btn-sm">Browse all vacancies</Link>
        </div>
      </div>
    );
  }

  const track = vacancyTrack(vacancy);
  const classes = Array.isArray(vacancy.classes) ? vacancy.classes.join(", ") : vacancy.classes;
  const facts = [
    ["Subject", vacancy.subject],
    ["Track", track],
    ["Experience", vacancy.min_experience],
    ["Location", vacancy.location || vacancy.city],
    ["Type", vacancy.type],
    ["Classes", classes],
    ["Board", vacancy.board],
  ].filter(([, v]) => v);
  const isSaved = saved.has(vacancy.id);
  const posted = timeAgo(vacancy.created_at);

  return (
    <div>
      <section className="fk-container" style={{ paddingTop: 32 }}>
        <nav aria-label="Breadcrumb" style={{ display: "flex", gap: 6, alignItems: "center", fontSize: 13, color: "var(--text-muted)", flexWrap: "wrap" }}>
          <Link to="/careers" style={{ color: "var(--text-muted)" }}>Vacancies</Link>
          <span>/</span>
          <Link to={`/careers?subject=${encodeURIComponent(vacancy.subject)}`} style={{ color: "var(--text-muted)" }}>{vacancy.subject}</Link>
          <span>/</span>
          <span style={{ color: "var(--text-primary)" }}>{vacancy.city}</span>
        </nav>
      </section>

      <section className="fk-container" style={{ paddingTop: 24, paddingBottom: 96, display: "grid", gridTemplateColumns: "repeat(auto-fit, minmax(min(100%, 320px), 1fr))", gap: 32, alignItems: "start" }}>
        <article className="wide" style={{ minWidth: 0, display: "flex", flexDirection: "column", gap: 28 }}>
          <div style={{ display: "flex", gap: 16, alignItems: "flex-start" }}>
            <SubjectAvatar subject={vacancy.subject} size={56} radius={14} />
            <div style={{ display: "flex", flexDirection: "column", gap: 6, minWidth: 0 }}>
              <span style={{ fontSize: 14, color: "var(--text-muted)" }}>
                {vacancy.institute_name}{posted && ` · Posted ${posted.toLowerCase()}`}
              </span>
              <h1 style={{ textWrap: "balance" }}>{vacancy.title}</h1>
              {(vacancy.urgency === "Urgent" || vacancy.urgency === "High") && (
                <span style={{ marginTop: 4 }}>
                  <span className={`tag ${vacancy.urgency === "Urgent" ? "tag-red" : "tag-amber"}`}>{vacancy.urgency === "Urgent" ? "Urgent, immediate joining" : "High priority"}</span>
                </span>
              )}
            </div>
          </div>

          <div className="facts-strip">
            {facts.map(([k, v]) => (
              <div key={k}>
                <span className="k">{k}</span>
                <span className="v">{v}</span>
              </div>
            ))}
          </div>

          <div style={{ display: "flex", flexDirection: "column", gap: 12 }}>
            <h2 style={{ fontSize: 17, letterSpacing: "-0.015em" }}>The role</h2>
            {vacancy.description ? (
              <div className="check-list">
                {vacancy.description.split(/\n+/).map((line) => line.trim()).filter(Boolean).map((line, i) => (
                  <div key={i}>
                    <span className="check-bullet"><Check size={11} strokeWidth={2.5} /></span>
                    <span style={{ textWrap: "pretty" }}>{line.replace(/^[-•*]\s*/, "")}</span>
                  </div>
                ))}
              </div>
            ) : (
              <p style={{ color: "var(--text-muted)", fontSize: 15 }}>The institute has not added a description yet. Apply to start the conversation.</p>
            )}
          </div>
        </article>

        <aside className="float-card sticky-aside">
          {done ? (
            <div style={{ padding: "24px 20px", display: "flex", flexDirection: "column", gap: 12, alignItems: "flex-start" }}>
              <span className="done-circle"><Check size={16} /></span>
              <span style={{ fontSize: 17, fontWeight: 600 }}>Application sent</span>
              <span style={{ fontSize: 14, lineHeight: 1.55, color: "var(--text-muted)" }}>
                You'll get a notification when the institute reviews it or invites you to a demo round.
              </span>
              <Link to="/teacher/applications" className="btn btn-black" style={{ alignSelf: "stretch", minHeight: 44, borderRadius: 11, marginTop: 4 }}>Track application</Link>
            </div>
          ) : (
            <div style={{ padding: 20, display: "flex", flexDirection: "column", gap: 14 }}>
              <div style={{ display: "flex", justifyContent: "space-between", alignItems: "baseline", gap: 12 }}>
                <span style={{ fontSize: 13, color: "var(--text-muted)" }}>Salary</span>
                <span className="mono" style={{ fontSize: 15, fontWeight: 500, textAlign: "right" }}>{vacancy.salary_range || "Negotiable"}</span>
              </div>
              <div style={{ display: "flex", flexDirection: "column", gap: 6, padding: 12, borderRadius: 10, background: "#FAFAFA", border: "1px solid #F4F4F5" }}>
                {["Profile review", "Whiteboard demo lecture", "Final discussion & offer"].map((t, i) => (
                  <span key={t} style={{ display: "flex", alignItems: "center", gap: 8, fontSize: 13, color: "var(--text-tertiary)" }}>
                    <span className="mono" style={{ fontSize: 11, color: "var(--text-faint)" }}>0{i + 1}</span>{t}
                  </span>
                ))}
              </div>
              <ApplyButton vacancy={vacancy} onApplied={() => setDone(true)} className="btn-lg" />
              <button type="button" className="btn btn-outline" style={{ minHeight: 44, borderRadius: 11, fontSize: 14.5 }} aria-pressed={isSaved} onClick={() => saved.toggle(vacancy.id)}>
                {isSaved ? <><BookmarkCheck size={16} /> Saved</> : <><Bookmark size={16} /> Save for later</>}
              </button>
            </div>
          )}
        </aside>
      </section>
    </div>
  );
}
