import { subjectAbbr, subjectTint } from "@/shared/utils/subject";

export default function SubjectAvatar({ subject, size = 44, radius }) {
  const [bg, ink] = subjectTint(subject);
  return (
    <span
      className="subject-avatar"
      aria-hidden="true"
      style={{ width: size, height: size, borderRadius: radius ?? Math.round(size / 4), background: bg, color: ink, fontSize: size >= 52 ? 16 : size <= 36 ? 12 : 13 }}
    >
      {subjectAbbr(subject)}
    </span>
  );
}
