import { useState } from "react";
import { Link, useParams } from "react-router";
import { BookOpen, Briefcase, Check, GraduationCap, MapPin, PlayCircle } from "lucide-react";
import { useFacultyProfile } from "../hooks/useFaculty";
import UnlockAction from "../components/UnlockAction";
import { ShortlistButton } from "../components/TeacherCard";
import LoadingState from "@/shared/components/LoadingState";
import { useSeo } from "@/shared/seo/useSeo";
import { breadcrumbSchema, teacherProfileSchema } from "@/shared/seo/schema";
import { isVerifiedProfile } from "@/shared/utils/format";
import { initialsOf, teacherStatus, teacherTrack } from "@/shared/utils/subject";

const list = (value) => (Array.isArray(value) ? value.filter(Boolean).join(", ") : value);

/** Experience rows from work_history, falling back to current + previous organisations. */
const historyOf = (t) => {
  const rows = (Array.isArray(t.work_history) ? t.work_history : [])
    .map((h) => ({
      role: h.designation || h.role || h.title || h.position,
      org: h.organization || h.organisation || h.company || h.institute,
      years: [h.from || h.start || h.start_year, h.current ? "now" : h.to || h.end || h.end_year].filter(Boolean).join(" – ") || h.duration,
      current: Boolean(h.current || h.is_current),
    }))
    .filter((h) => h.role || h.org);
  if (rows.length) return rows;
  const fallback = [];
  if (t.current_designation || t.current_organization) fallback.push({ role: t.current_designation || `${t.primary_subject || ""} faculty`.trim(), org: t.current_organization, years: "Current", current: true });
  (t.previous_organizations || []).filter(Boolean).forEach((org) => fallback.push({ role: "Faculty", org }));
  return fallback;
};

export default function FacultyProfilePage() {
  const { id } = useParams();
  const { data: teacher, isLoading, isError } = useFacultyProfile(id);
  const [photoFailed, setPhotoFailed] = useState(false);
  const crumbs = [{ name: "Home", path: "/" }, { name: "Faculty directory", path: "/faculty" }, { name: teacher?.name || "Faculty profile" }];
  useSeo({
    title: teacher ? `${teacher.name}${teacher.primary_subject ? ` — ${teacher.primary_subject} Faculty` : ""}${teacher.city ? `, ${teacher.city}` : ""}` : "Faculty profile",
    description: teacher
      ? teacher.headline || teacher.bio || `${teacher.name} is a ${teacher.primary_subject || "subject"} educator${teacher.experience_years ? ` with ${teacher.experience_years}+ years of experience` : ""} on FacultyKart.`
      : undefined,
    path: `/faculty/${id}`,
    type: "profile",
    image: teacher?.profile_photo_url || undefined,
    noindex: isError,
    jsonLd: teacher ? [teacherProfileSchema(teacher), breadcrumbSchema(crumbs)] : null,
  });

  if (isLoading) return <LoadingState label="Opening profile" />;

  if (isError || !teacher) {
    return (
      <div className="fk-container" style={{ maxWidth: 640, padding: "80px 20px" }}>
        <div className="empty-state-card">
          <h3>Profile not available</h3>
          <p>This faculty profile is private or no longer active.</p>
          <Link to="/faculty" className="btn btn-outline btn-sm">Browse faculty directory</Link>
        </div>
      </div>
    );
  }

  const subject = teacher.primary_subject || teacher.subjects?.[0];
  const track = teacherTrack(teacher);
  const city = teacher.city || teacher.preferred_location;
  const [status] = teacherStatus(teacher);
  const history = historyOf(teacher);
  const verified = isVerifiedProfile(teacher);
  const meta = [
    [BookOpen, subject && `${subject} faculty`],
    [GraduationCap, track],
    [MapPin, city],
    [Briefcase, teacher.experience_years != null && `${teacher.experience_years} yrs experience`],
  ].filter(([, text]) => text);
  const facts = [
    ["Experience", teacher.experience_years != null ? `${teacher.experience_years} years` : teacher.experience_range],
    ["Based in", city],
    ["Education", teacher.qualification],
    ["Track", track],
    ["Subjects", list(teacher.subjects)],
    ["Classes", list(teacher.classes_taught)],
    ["Mode", teacher.teaching_mode || list(teacher.work_modes)],
    ["Languages", list(teacher.languages)],
    ["Availability", teacher.availability],
    ["Expected CTC", teacher.expected_ctc],
  ].filter(([, v]) => v);

  return (
    <div>
      <section className="fk-container" style={{ paddingTop: 32 }}>
        <nav aria-label="Breadcrumb" style={{ display: "flex", gap: 6, fontSize: 13, color: "var(--text-muted)" }}>
          <Link to="/faculty" style={{ color: "var(--text-muted)" }}>Faculty</Link>
          {subject && <><span>/</span><span style={{ color: "var(--text-primary)" }}>{subject}</span></>}
        </nav>
      </section>

      <section className="fk-container" style={{ paddingTop: 20 }}>
        <div className="profile-cover">
          <div className="dark-panel banner" aria-hidden="true">
            {subject && <span className="banner-word">{subject}</span>}
          </div>
          <div className="info">
            <div className="profile-top">
              <div className="profile-portrait-wrap">
                <div className="profile-portrait">
                  {teacher.profile_photo_url && !photoFailed ? (
                    <img src={teacher.profile_photo_url} alt={teacher.name} width="112" height="112" onError={() => setPhotoFailed(true)} />
                  ) : (
                    initialsOf(teacher.name)
                  )}
                </div>
                {verified && <span className="portrait-badge" title="KYC verified"><Check size={14} strokeWidth={3} aria-hidden="true" /></span>}
              </div>
              <div className="profile-actions">
                <UnlockAction teacher={teacher} compact />
                <ShortlistButton teacher={teacher} size="md" />
              </div>
            </div>

            <div className="profile-id">
              <div style={{ display: "flex", gap: 6, flexWrap: "wrap" }}>
                {verified && <span className="badge badge-verified"><Check size={12} aria-hidden="true" /> KYC verified</span>}
                {status === "Open to offers" && <span className="badge badge-pending">Open to offers</span>}
              </div>
              <h1 style={{ fontSize: "clamp(26px,3.4vw,36px)", letterSpacing: "-0.035em", lineHeight: 1.1 }}>{teacher.name}</h1>
              {teacher.headline && <p className="profile-headline">{teacher.headline}</p>}
              {meta.length > 0 && (
                <ul className="profile-meta">
                  {meta.map(([Icon, text]) => (
                    <li key={text}><Icon size={15} aria-hidden="true" />{text}</li>
                  ))}
                </ul>
              )}
            </div>
          </div>
        </div>
      </section>

      <section className="fk-container" style={{ paddingTop: 20, paddingBottom: 96, display: "grid", gridTemplateColumns: "repeat(auto-fit, minmax(min(100%, 320px), 1fr))", gap: 16, alignItems: "start" }}>
        <div className="wide" style={{ display: "flex", flexDirection: "column", gap: 16, minWidth: 0 }}>
          {teacher.demo_video_url && (
            <div className="card" style={{ borderRadius: 16, display: "flex", flexDirection: "column", gap: 14 }}>
              <span style={{ fontSize: 15, fontWeight: 600 }}>Demo lecture</span>
              <a href={/^https?:\/\//i.test(teacher.demo_video_url || "") ? teacher.demo_video_url : undefined} target="_blank" rel="noopener noreferrer" style={{ position: "relative", aspectRatio: "16 / 9", borderRadius: 12, overflow: "hidden", background: "#18181B", display: "grid", placeItems: "center", color: "#fff" }}>
                <PlayCircle size={44} strokeWidth={1.25} aria-hidden="true" />
                <span className="sr-only">Watch demo lecture</span>
              </a>
              <span style={{ fontSize: 13.5, color: "var(--text-muted)" }}>Recorded whiteboard session</span>
            </div>
          )}

          {(teacher.headline || teacher.bio) && (
            <div className="card" style={{ borderRadius: 16, display: "flex", flexDirection: "column", gap: 10 }}>
              <span style={{ fontSize: 15, fontWeight: 600 }}>About</span>
              {teacher.headline && <p style={{ fontSize: 15, fontWeight: 500 }}>{teacher.headline}</p>}
              {teacher.bio && <p style={{ whiteSpace: "pre-line", lineHeight: 1.7, color: "var(--text-tertiary)", fontSize: 14.5 }}>{teacher.bio}</p>}
            </div>
          )}

          <div className="card" style={{ borderRadius: 16, display: "flex", flexDirection: "column", gap: 14 }}>
            <span style={{ fontSize: 15, fontWeight: 600 }}>Experience</span>
            {history.length ? (
              <div className="timeline">
                {history.map((h, i) => (
                  <div key={i} data-current={h.current || i === 0}>
                    <span style={{ fontSize: 14.5, fontWeight: 500 }}>{h.role}</span>
                    <span style={{ fontSize: 13, color: "var(--text-muted)" }}>{[h.org, h.years].filter(Boolean).join(" · ")}</span>
                  </div>
                ))}
              </div>
            ) : (
              <span style={{ fontSize: 14, color: "var(--text-muted)" }}>No work history added yet.</span>
            )}
          </div>
        </div>

        <aside className="sticky-aside" style={{ border: "1px solid var(--border-color)", borderRadius: 16, background: "#FAFAFA", padding: "6px 14px" }}>
          <dl className="kv-list">
            {facts.map(([k, v]) => (
              <div key={k} style={{ fontSize: 13.5 }}>
                <dt>{k}</dt>
                <dd>{v}</dd>
              </div>
            ))}
          </dl>
        </aside>
      </section>
    </div>
  );
}
