import { Link } from "react-router";
import { Lock, Mail, RefreshCw, ShieldCheck, Wrench } from "lucide-react";
import { BrandMark } from "@/shared/components/layout/Navbar";

/** Full-screen page shown to visitors while maintenance mode is on (admins and sign-in still work). */
export default function MaintenanceScreen({ message, contactEmail }) {
  const displayMessage =
    (typeof message === "string" && message.trim()) || "FacultyKart is undergoing scheduled maintenance. We'll be back shortly.";
  const email = contactEmail || "contact@facultykart.in";

  return (
    <div className="maint-shell">
      <div className="dot-grid" style={{ inset: 0 }} />
      <div className="brand-glow" style={{ top: "28%" }} />

      <header className="maint-top">
        <BrandMark />
        <Link to="/auth?mode=login" className="link-quiet" style={{ display: "inline-flex", alignItems: "center", gap: 6 }}>
          <Lock size={14} aria-hidden="true" /> Admin sign in
        </Link>
      </header>

      <main className="maint-center">
        <div className="maint-col">
          <span className="announce-pill" style={{ paddingLeft: 10, alignSelf: "center" }}>
            <span className="maint-dot" aria-hidden="true" /> Scheduled maintenance
          </span>

          <h1 className="gradient-title maint-title">We&apos;ll be back shortly</h1>
          <p className="lead" style={{ maxWidth: 520, margin: "0 auto" }}>{displayMessage}</p>

          <div className="maint-card">
            <div className="maint-row">
              <span className="maint-row-icon" style={{ background: "#FFFBEB", color: "#B45309" }}><Wrench size={15} aria-hidden="true" /></span>
              <span className="maint-row-text">
                <strong>Upgrade in progress</strong>
                <span>The site and API are paused while we work.</span>
              </span>
            </div>
            <div className="maint-row">
              <span className="maint-row-icon" style={{ background: "var(--color-brand-light)", color: "var(--color-brand-green)" }}><ShieldCheck size={15} aria-hidden="true" /></span>
              <span className="maint-row-text">
                <strong>Your data is safe</strong>
                <span>Profiles, applications and payments are unchanged.</span>
              </span>
            </div>
            <div className="maint-row">
              <span className="maint-row-icon" style={{ background: "#F4F4F5", color: "var(--text-tertiary)" }}><Mail size={15} aria-hidden="true" /></span>
              <span className="maint-row-text">
                <strong>Need urgent help?</strong>
                <a href={`mailto:${email}`} className="link-brand">{email}</a>
              </span>
            </div>
          </div>

          <div style={{ display: "flex", gap: 8, justifyContent: "center", flexWrap: "wrap" }}>
            <button type="button" className="btn btn-black" onClick={() => window.location.reload()}>
              <RefreshCw size={15} aria-hidden="true" /> Try again
            </button>
            <a href={`mailto:${email}`} className="btn btn-outline">Contact support</a>
          </div>
        </div>
      </main>

      <footer className="maint-foot">© {new Date().getFullYear()} FacultyKart</footer>
    </div>
  );
}
