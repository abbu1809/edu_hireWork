import { memo, useState } from "react";
import { Link } from "react-router";
import { Check } from "lucide-react";
import { isVerifiedProfile } from "@/shared/utils/format";
import { initialsOf, teacherStatus, teacherTrack } from "@/shared/utils/subject";
import { useShortlist } from "@/shared/hooks/useLocalSet";
import { useAuth } from "@/features/auth/hooks/useAuth";

export function TeacherAvatar({ teacher, size = 48, rounded = "50%" }) {
  const verified = isVerifiedProfile(teacher);
  const [photoFailed, setPhotoFailed] = useState(false);
  return (
    <span className="avatar-wrap" style={{ width: size, height: size }}>
      <span
        style={{
          position: "absolute", inset: 0, borderRadius: rounded, overflow: "hidden",
          background: "linear-gradient(135deg,#F4F4F5,#E4E4E7)", color: "#3F3F46",
          display: "grid", placeItems: "center", fontWeight: 600, fontSize: size >= 64 ? 22 : 14,
        }}
      >
        {teacher.profile_photo_url && !photoFailed ? (
          <img src={teacher.profile_photo_url} alt="" loading="lazy" decoding="async" width={size} height={size} onError={() => setPhotoFailed(true)} style={{ width: "100%", height: "100%", objectFit: "cover" }} />
        ) : (
          initialsOf(teacher.name)
        )}
      </span>
      {verified && size >= 40 && (
        <span className="avatar-check" title="Verified" style={{ background: "var(--color-brand-green)" }}>
          <Check size={9} strokeWidth={3.5} aria-hidden="true" />
        </span>
      )}
    </span>
  );
}

export const teacherSummary = (t) => t.headline || t.bio || "";

/**
 * Shortlisting is a hiring tool: institutes get the toggle, signed-out visitors are
 * invited to sign up as an institute, teachers and admins see nothing.
 */
export function ShortlistButton({ teacher, size = "sm" }) {
  const { currentUser, role } = useAuth();
  const shortlist = useShortlist();
  const on = shortlist.has(teacher.id);
  const sizeClass = size === "sm" ? "btn-sm" : "";
  const sizeStyle = size === "sm" ? { minHeight: 32, height: 32 } : undefined;
  if (!currentUser) {
    return (
      <Link to="/auth?mode=signup&role=institute" className={`btn btn-outline ${sizeClass}`} style={sizeStyle}>
        Shortlist
      </Link>
    );
  }
  if (role !== "institute") return null;
  return (
    <button
      type="button"
      className={`btn ${on ? "btn-black" : "btn-outline"} ${size === "sm" ? "btn-sm" : ""}`}
      style={size === "sm" ? { minHeight: 32, height: 32 } : undefined}
      aria-pressed={on}
      onClick={() => shortlist.toggle(teacher.id)}
    >
      {on ? <><Check size={14} aria-hidden="true" /> Shortlisted</> : "Shortlist"}
    </button>
  );
}

const TONE = { amber: ["#F59E0B", "var(--text-muted)"], green: ["#10B981", "var(--color-brand-green)"], grey: ["#D4D4D8", "var(--text-muted)"] };

/** Faculty card. `action` replaces the shortlist toggle in the footer; `children` adds rows. */
function TeacherCard({ teacher, action, children }) {
  const subject = teacher.primary_subject || teacher.subjects?.[0] || "Faculty";
  const track = teacherTrack(teacher);
  const city = teacher.city || teacher.preferred_location;
  const [status, tone] = teacherStatus(teacher);
  const [dot, color] = TONE[tone];

  return (
    <article className="faculty-card">
      <Link to={`/faculty/${teacher.id}`} className="body" style={{ color: "var(--text-primary)" }}>
        <span style={{ display: "flex", gap: 12, alignItems: "center" }}>
          <TeacherAvatar teacher={teacher} />
          <span style={{ display: "flex", flexDirection: "column", gap: 2, minWidth: 0 }}>
            <span style={{ fontSize: 15.5, fontWeight: 600, letterSpacing: "-0.01em", whiteSpace: "nowrap", overflow: "hidden", textOverflow: "ellipsis" }}>{teacher.name}</span>
            <span style={{ fontSize: 13, color: "var(--text-muted)" }}>{[subject, track].filter(Boolean).join(" · ")}</span>
          </span>
        </span>
        <span className="stats" style={{ background: "#FAFAFA" }}>
          <div><span className="k">Exp.</span><span className="v">{teacher.experience_years != null ? `${teacher.experience_years} yrs` : teacher.experience_range || "—"}</span></div>
          <div><span className="k">City</span><span className="v">{city || "—"}</span></div>
          <div><span className="k">Degree</span><span className="v">{teacher.qualification || "—"}</span></div>
        </span>
      </Link>
      {children && <div style={{ padding: "0 16px 14px" }}>{children}</div>}
      <div className="foot">
        <span style={{ display: "flex", alignItems: "center", gap: 6, fontSize: 12.5, color }}>
          <span style={{ width: 6, height: 6, borderRadius: "50%", background: dot }} />{status}
        </span>
        {action ?? <ShortlistButton teacher={teacher} />}
      </div>
    </article>
  );
}

export default memo(TeacherCard);
