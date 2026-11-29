// Subject avatar tints from the v3 design: [background, ink].
const TINTS = {
  Physics: ["#EEF2FF", "#4338CA"],
  Chemistry: ["#FFF7ED", "#C2410C"],
  Mathematics: ["#ECFEFF", "#0E7490"],
  Maths: ["#ECFEFF", "#0E7490"],
  Biology: ["#ECFDF5", "#047857"],
  English: ["#FDF2F8", "#BE185D"],
};

export const subjectTint = (subject) => {
  const key = Object.keys(TINTS).find((k) => String(subject || "").toLowerCase().startsWith(k.toLowerCase()));
  return TINTS[key] || ["#F4F4F5", "#3F3F46"];
};

export const subjectAbbr = (subject) => String(subject || "—").slice(0, 2).toUpperCase();

/** "2026-11-27T…" → "2d ago" / "Today". */
export const timeAgo = (value) => {
  if (!value) return "";
  const ms = Date.now() - new Date(value).getTime();
  if (Number.isNaN(ms)) return "";
  const d = Math.floor(ms / 86400000);
  if (d <= 0) return "Today";
  if (d < 7) return `${d}d ago`;
  if (d < 30) return `${Math.floor(d / 7)}w ago`;
  return `${Math.floor(d / 30)}mo ago`;
};

/** Exam track of a vacancy, read from its title, board and classes. */
export const vacancyTrack = (v) => {
  const text = [v?.title, v?.board, ...(Array.isArray(v?.classes) ? v.classes : [v?.classes])].join(" ").toUpperCase();
  if (text.includes("JEE")) return "IIT-JEE";
  if (text.includes("NEET")) return "NEET";
  return "K-12";
};

export const TRACKS = ["IIT-JEE", "NEET", "K-12"];

/** Exam track of a teacher, read from exam categories, target levels and classes. */
export const teacherTrack = (t) => {
  const text = [...(t?.exam_categories || []), ...(t?.target_levels || []), ...(t?.classes_taught || [])].join(" ").toUpperCase();
  if (text.includes("JEE")) return "IIT-JEE";
  if (text.includes("NEET")) return "NEET";
  if (text) return "K-12";
  return "";
};

/** Hiring status shown on faculty cards: [label, tone]. */
export const teacherStatus = (t) => {
  if (t?.profile_status && t.profile_status !== "Active") return ["Not looking", "grey"];
  if (t?.availability) return ["Open to offers", "amber"];
  return ["Not looking", "grey"];
};

export const initialsOf = (name, fallback = "T") =>
  String(name || "").trim().split(/\s+/).slice(0, 2).map((w) => w[0]?.toUpperCase()).join("") || fallback;
