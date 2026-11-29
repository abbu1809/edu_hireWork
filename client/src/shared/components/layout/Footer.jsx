import { Link } from "react-router";
import { BrandMark } from "./Navbar";
import NewsletterSignup from "@/features/site/components/NewsletterSignup";

const COLUMNS = [
  {
    title: "Teachers",
    links: [
      ["Browse vacancies", "/careers"],
      ["Create profile", "/auth?mode=signup&role=teacher"],
      ["My applications", "/teacher/applications"],
      ["Career guides", "/teacher-updates"],
    ],
  },
  {
    title: "Institutions",
    links: [
      ["Faculty directory", "/faculty"],
      ["Post a vacancy", "/auth?mode=signup&role=institute"],
      ["Dashboard", "/institute"],
      ["Recruiter hub", "/institute-updates"],
    ],
  },
  {
    title: "Company",
    links: [
      ["About", "/about"],
      ["Contact", "/contact"],
      ["Partner institutes", "/institutes"],
      ["Blog", "/blog"],
    ],
  },
];

export default function Footer() {
  return (
    <footer className="site-footer">
      <NewsletterSignup />
      <div className="site-footer-grid">
        <div className="site-footer-brand">
          <BrandMark />
          <span style={{ color: "var(--text-muted)", lineHeight: 1.5 }}>Faculty hiring for JEE, NEET and schools.</span>
        </div>
        {COLUMNS.map((col) => (
          <div key={col.title} className="site-footer-col">
            <span className="col-title">{col.title}</span>
            {col.links.map(([label, to]) => (
              <Link key={label} to={to}>{label}</Link>
            ))}
          </div>
        ))}
      </div>
      <div className="site-footer-bottom">
        <span>© {new Date().getFullYear()} FacultyKart</span>
        <span style={{ display: "flex", gap: 18, flexWrap: "wrap" }}>
          <Link to="/privacy">Privacy</Link>
          <Link to="/terms">Terms</Link>
          <Link to="/disclaimer">Disclaimer</Link>
        </span>
      </div>
    </footer>
  );
}
