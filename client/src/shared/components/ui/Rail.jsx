import { Link } from "react-router";

/** Section heading with a fixed height, used on both sides of a dashboard row so content tops line up. */
export function SectionHead({ title, to, label = "View all", children }) {
  return (
    <div className="section-head">
      <span className="t">{title}</span>
      {children}
      {to && <Link to={to} className="link-brand" style={{ fontSize: 13.5 }}>{label}</Link>}
    </div>
  );
}

/** Side card: heading outside the box (same height as the main column's headings), content inside. */
export function RailCard({ title, to, linkLabel = "View all", children }) {
  return (
    <div>
      {title && <SectionHead title={title} to={to} label={linkLabel} />}
      <section className="rail-card">{children}</section>
    </div>
  );
}
