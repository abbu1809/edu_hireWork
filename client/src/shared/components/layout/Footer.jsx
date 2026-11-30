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

// Brand icons drawn in the same 24px / 2px-stroke style as lucide, so they sit with the rest of the UI.
const SOCIAL_ICONS = {
  Instagram: (
    <>
      <rect x="2" y="2" width="20" height="20" rx="5" />
      <path d="M16 11.37A4 4 0 1 1 12.63 8 4 4 0 0 1 16 11.37z" />
      <path d="M17.5 6.5h.01" />
    </>
  ),
  WhatsApp: (
    <>
      <path d="M3 21l1.65-3.8a9 9 0 1 1 3.4 2.9L3 21" />
      <path d="M9 10a.5.5 0 0 0 1 0V9a.5.5 0 0 0-1 0v1a5 5 0 0 0 5 5h1a.5.5 0 0 0 0-1h-1a.5.5 0 0 0 0 1" />
    </>
  ),
  GitHub: (
    <>
      <path d="M15 22v-4a4.8 4.8 0 0 0-1-3.5c3 0 6-2 6-5.5.08-1.25-.27-2.48-1-3.5.28-1.15.28-2.35 0-3.5 0 0-1 0-3 1.5-2.64-.5-5.36-.5-8 0C6 2 5 2 5 2c-.3 1.15-.3 2.35 0 3.5A5.4 5.4 0 0 0 4 9c0 3.5 3 5.5 6 5.5-.39.49-.68 1.05-.85 1.65-.17.6-.22 1.23-.15 1.85v4" />
      <path d="M9 18c-4.51 2-5-2-7-2" />
    </>
  ),
  LinkedIn: (
    <>
      <path d="M16 8a6 6 0 0 1 6 6v7h-4v-7a2 2 0 0 0-4 0v7h-4v-7a6 6 0 0 1 6-6z" />
      <rect x="2" y="9" width="4" height="12" />
      <circle cx="4" cy="4" r="2" />
    </>
  ),
};

const INSTAGRAM_URL = "https://www.instagram.com/facultykart?avpt=ZmF0cTV2enEzcmM4&utm_source=qr";
const WHATSAPP_NUMBER = ""; // e.g. "919876543210" (country code + number). Empty → uses the admin support phone; icon hidden if both are empty
const LINKEDIN_URL = "https://www.linkedin.com/company/facultykart"; // same as sameAs in index.html

// Developer credit in the bottom row: hidden until DEVELOPER_NAME is set; each link shows only when filled.
const DEVELOPER_NAME = "Abhishek";
const DEVELOPER_GITHUB = "https://github.com/abbu1809";
const DEVELOPER_LINKEDIN = "https://www.linkedin.com/in/abhishekverma1809";

export default function Footer() {
  const { data: settings } = usePlatformSettings();
  const email = settings?.contact_email || "contact@facultykart.in";
  const whatsapp = String(WHATSAPP_NUMBER || settings?.support_phone || "").replace(/\D/g, "");
  const social = [
    ["Instagram", INSTAGRAM_URL],
    ["WhatsApp", whatsapp && `https://wa.me/${whatsapp.length === 10 ? `91${whatsapp}` : whatsapp}`],
    ["LinkedIn", LINKEDIN_URL],
  ].filter(([, url]) => url);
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
          {social.length > 0 && (
            <div className="site-footer-social">
              {social.map(([name, url]) => (
                <a key={name} href={url} target="_blank" rel="noopener noreferrer" aria-label={`FacultyKart on ${name}`} title={name}>
                  <svg viewBox="0 0 24 24" width="16" height="16" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round" aria-hidden="true">
                    {SOCIAL_ICONS[name]}
                  </svg>
                </a>
              ))}
            </div>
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
        {/* Always rendered so the legal links keep the right-hand column even while the credit is empty. */}
        <span className="site-footer-credit">
          {DEVELOPER_NAME && (
            <>
              Developed by <span className="site-footer-credit-name">{DEVELOPER_NAME}</span>
              {[["GitHub", DEVELOPER_GITHUB], ["LinkedIn", DEVELOPER_LINKEDIN]].filter(([, url]) => url).map(([name, url]) => (
                <a key={name} href={url} target="_blank" rel="noopener noreferrer" aria-label={`${DEVELOPER_NAME} on ${name}`} title={name}>
                  <svg viewBox="0 0 24 24" width="14" height="14" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round" aria-hidden="true">
                    {SOCIAL_ICONS[name]}
                  </svg>
                </a>
              ))}
            </>
          )}
        </span>
        <span style={{ display: "flex", gap: 18, flexWrap: "wrap" }}>
          <Link to="/privacy">Privacy</Link>
          <Link to="/terms">Terms</Link>
          <Link to="/disclaimer">Disclaimer</Link>
        </span>
      </div>
    </footer>
  );
}
