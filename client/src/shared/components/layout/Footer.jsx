import { Link } from "react-router";
import { BrandMark } from "./Navbar";
import { Mail, MapPin, Phone } from "lucide-react";
import NewsletterSignup from "@/features/site/components/NewsletterSignup";
import { usePlatformSettings } from "@/features/site/hooks/useSite";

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
  const { data: settings } = usePlatformSettings();
  const email = settings?.contact_email || "contact@facultykart.in";
  return (
    <footer className="site-footer">
      <NewsletterSignup />
      <div className="site-footer-grid">
        <div className="site-footer-brand">
          <BrandMark />
          <span style={{ color: "var(--text-muted)", lineHeight: 1.5, maxWidth: 300 }}>
            India&apos;s faculty hiring platform. Verified IIT-JEE, NEET, Foundation and K-12 teachers, matched with coaching institutes, colleges and schools.
          </span>
          <a href={`mailto:${email}`} className="site-footer-contact"><Mail size={14} aria-hidden="true" />{email}</a>
          {settings?.support_phone && (
            <a href={`tel:${String(settings.support_phone).replace(/\s/g, "")}`} className="site-footer-contact"><Phone size={14} aria-hidden="true" />{settings.support_phone}</a>
          )}
          {settings?.office_address && (
            <span className="site-footer-contact"><MapPin size={14} aria-hidden="true" />{settings.office_address}</span>
          )}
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
