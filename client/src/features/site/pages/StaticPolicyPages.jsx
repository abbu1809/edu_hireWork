import { useState } from "react";
import { Link } from "react-router";
import { Check } from "lucide-react";
import { useContactInquiry, usePlatformSettings } from "../hooks/useSite";
import { useSeo, SITE_URL } from "@/shared/seo/useSeo";
import { breadcrumbSchema } from "@/shared/seo/schema";
import { notify } from "@/shared/utils/notify";

const DESCRIPTIONS = {
  about:
    "FacultyKart connects coaching institutes, colleges and schools across India with verified IIT-JEE, NEET, Foundation and K-12 faculty — KYC checks, demo lectures and direct hiring.",
  contact: "Contact the FacultyKart team about verification, posting vacancies or your account.",
  privacy: "How FacultyKart collects, protects and masks educator and institute data, including contact details and payments.",
  terms: "Terms of service for institutes and educators using the FacultyKart hiring platform.",
  disclaimer: "FacultyKart is a hiring mediation and verification platform; employment contracts are between candidates and institutions.",
};

const TITLES = {
  about: "About",
  contact: "Contact",
  privacy: "Privacy policy",
  terms: "Terms of service",
  disclaimer: "Disclaimer",
};

const PILLARS = [
  ["01", "KYC-verified profiles", "Faculty identity and credentials are checked before a profile goes live."],
  ["02", "Whiteboard demo rounds", "Institutions see how a teacher explains a concept before the first call."],
  ["03", "Direct hiring", "Teachers and institutions talk directly, with one pipeline from shortlist to offer."],
];

const TOPICS = ["Account & login", "KYC / verification", "Posting a vacancy", "Billing", "Something else"];

function AboutPage() {
  return (
    <div style={{ overflowX: "hidden" }}>
      <section style={{ position: "relative", padding: "clamp(64px,10vw,112px) 20px 0" }}>
        <div className="dot-grid" style={{ WebkitMaskImage: "radial-gradient(ellipse 60% 50% at 50% 30%, #000 30%, transparent 75%)", maskImage: "radial-gradient(ellipse 60% 50% at 50% 30%, #000 30%, transparent 75%)" }} />
        <div style={{ position: "relative", maxWidth: 820, margin: "0 auto", textAlign: "center", display: "flex", flexDirection: "column", alignItems: "center", gap: 18 }}>
          <span className="kicker">About FacultyKart</span>
          <h1 className="gradient-title" style={{ fontSize: "clamp(36px,6vw,64px)", lineHeight: 1.02, letterSpacing: "-0.045em", textWrap: "balance" }}>
            Built for the way Indian institutions hire faculty.
          </h1>
          <p style={{ fontSize: 17, lineHeight: 1.6, color: "var(--text-muted)", maxWidth: 620, textWrap: "pretty" }}>
            FacultyKart connects coaching institutes, colleges and schools across Kota, Delhi NCR, Bangalore, Hyderabad and the rest of India with verified IIT-JEE, NEET, Foundation and K-12 faculty.
          </p>
        </div>
        <div style={{ position: "relative", maxWidth: 1120, margin: "clamp(40px,6vw,64px) auto 0", border: "1px solid var(--border-color)", borderRadius: 20, padding: 8, background: "#FAFAFA" }}>
          <div style={{ position: "relative", aspectRatio: "21 / 9", minHeight: 220, borderRadius: 14, overflow: "hidden", background: "#18181B" }} aria-hidden="true">
            <svg viewBox="0 0 840 360" width="100%" height="100%" preserveAspectRatio="xMidYMid slice" style={{ display: "block" }}>
              <g fill="none" stroke="#E4E4E7" strokeWidth="1.6" strokeLinecap="round" opacity="0.8">
                <path d="M120 250 Q 200 110 300 200 T 470 160" />
                <path d="M110 270 H 500 M 120 280 V 80" opacity="0.5" />
                <circle cx="640" cy="170" r="70" />
                <path d="M640 170 L 700 130" stroke="#6EE7B7" />
                <path d="M570 290 L 720 290" opacity="0.5" />
              </g>
              <g fill="#E4E4E7" fontFamily="Geist Mono, monospace" fontSize="18" opacity="0.85">
                <text x="140" y="70">x(t) = A sin(ωt + φ)</text>
                <text x="560" y="70" fill="#6EE7B7">ΔG = ΔH − TΔS</text>
                <text x="560" y="330" fontSize="14" fill="#A1A1AA">IIT-JEE · NEET · Foundation · K-12</text>
              </g>
            </svg>
          </div>
        </div>
      </section>

      <section className="fk-container" style={{ paddingTop: "clamp(64px,9vw,112px)", display: "grid", gridTemplateColumns: "repeat(auto-fit, minmax(min(100%, 300px), 1fr))", gap: 12 }}>
        {PILLARS.map(([n, t, d]) => (
          <div key={n} style={{ border: "1px solid var(--border-color)", borderRadius: 16, background: "#FAFAFA", padding: 22, display: "flex", flexDirection: "column", gap: 10 }}>
            <span className="mono" style={{ width: 34, height: 34, borderRadius: 9, background: "#fff", border: "1px solid var(--border-color)", display: "grid", placeItems: "center", fontSize: 12, color: "var(--color-brand-green)", boxShadow: "var(--shadow-xs)" }}>{n}</span>
            <span style={{ fontSize: 16, fontWeight: 600, letterSpacing: "-0.01em", marginTop: 8 }}>{t}</span>
            <span style={{ fontSize: 14, lineHeight: 1.55, color: "var(--text-muted)" }}>{d}</span>
          </div>
        ))}
      </section>

      <section className="fk-container" style={{ paddingTop: "clamp(64px,9vw,112px)", paddingBottom: "clamp(64px,9vw,112px)", display: "grid", gridTemplateColumns: "repeat(auto-fit, minmax(min(100%, 380px), 1fr))", gap: 12 }}>
        <div style={{ border: "1px solid var(--border-color)", borderRadius: 20, background: "#FAFAFA", padding: "clamp(24px,4vw,36px)", display: "flex", flexDirection: "column", gap: 18 }}>
          <span className="kicker">For teachers</span>
          <h2 style={{ fontSize: "clamp(24px,3vw,32px)", letterSpacing: "-0.035em", lineHeight: 1.1 }}>How teachers use FacultyKart</h2>
          <div style={{ display: "flex", flexDirection: "column", gap: 2 }}>
            {["Create a profile and complete KYC verification.", "Add a whiteboard demo lecture.", "Apply to vacancies and track every application."].map((t, i) => (
              <div key={t} style={{ display: "flex", gap: 12, alignItems: "center", padding: "11px 0", borderTop: "1px solid var(--border-color)" }}>
                <span style={{ width: 22, height: 22, flexShrink: 0, borderRadius: "50%", background: "#fff", border: "1px solid var(--border-color)", fontSize: 11, fontWeight: 600, display: "grid", placeItems: "center" }}>{i + 1}</span>
                <span style={{ fontSize: 14.5, lineHeight: 1.5, color: "var(--text-tertiary)" }}>{t}</span>
              </div>
            ))}
          </div>
          <Link to="/auth?mode=signup&role=teacher" className="btn btn-black" style={{ alignSelf: "flex-start" }}>Create your profile</Link>
        </div>
        <div className="dark-panel" style={{ padding: "clamp(24px,4vw,36px)", display: "flex", flexDirection: "column", gap: 18 }}>
          <span className="kicker">For institutions</span>
          <h2 style={{ fontSize: "clamp(24px,3vw,32px)", letterSpacing: "-0.035em", lineHeight: 1.1 }}>How institutions hire</h2>
          <div style={{ display: "flex", flexDirection: "column", gap: 2 }}>
            {["Verify your institute and post vacancies.", "Search the directory and review demo lectures.", "Shortlist, interview and hire directly."].map((t, i) => (
              <div key={t} style={{ display: "flex", gap: 12, alignItems: "center", padding: "11px 0", borderTop: "1px solid rgba(255,255,255,0.1)" }}>
                <span style={{ width: 22, height: 22, flexShrink: 0, borderRadius: "50%", background: "rgba(255,255,255,0.1)", fontSize: 11, fontWeight: 600, display: "grid", placeItems: "center" }}>{i + 1}</span>
                <span style={{ fontSize: 14.5, lineHeight: 1.5, color: "#C9DED4" }}>{t}</span>
              </div>
            ))}
          </div>
          <Link to="/auth?mode=signup&role=institute" className="btn btn-white" style={{ alignSelf: "flex-start" }}>Post a vacancy</Link>
        </div>
      </section>
    </div>
  );
}

function ContactPage() {
  const { data: settings } = usePlatformSettings();
  const contact = useContactInquiry();
  const [form, setForm] = useState({ name: "", email: "", role: "Teacher", topic: TOPICS[0], message: "" });
  const set = (k) => (e) => setForm({ ...form, [k]: e.target.value });

  const handleSubmit = (e) => {
    e.preventDefault();
    const { topic, ...rest } = form;
    contact.mutate(
      { ...rest, message: `[${topic}] ${form.message.trim()}` },
      { onError: (error) => notify.apiError(error, "Could not send your message") }
    );
  };

  const channels = [
    ["Email", settings?.contact_email || "contact@facultykart.in", (v) => `mailto:${v}`],
    ["Phone", settings?.support_phone, (v) => `tel:${String(v).replace(/\s/g, "")}`],
    ["Hours", settings?.support_hours],
    ["Office", settings?.office_address],
  ].filter(([, v]) => v);

  return (
    <section className="fk-container" style={{ paddingTop: "clamp(48px,7vw,88px)", paddingBottom: 96, display: "grid", gridTemplateColumns: "repeat(auto-fit, minmax(min(100%, 360px), 1fr))", gap: "40px 64px", alignItems: "start" }}>
      <div style={{ display: "flex", flexDirection: "column", gap: 18 }}>
        <span className="kicker">Contact support</span>
        <h1 style={{ fontSize: "clamp(32px,5vw,52px)", lineHeight: 1.02, letterSpacing: "-0.045em" }}>Talk to the FacultyKart team</h1>
        <p style={{ fontSize: 16, lineHeight: 1.6, color: "var(--text-muted)", maxWidth: 440, textWrap: "pretty" }}>
          Questions about verification, posting vacancies or your account. Tell us who you are and we&apos;ll route it to the right person.
        </p>
        <div style={{ border: "1px solid var(--border-color)", borderRadius: 14, background: "#FAFAFA", padding: "4px 14px", marginTop: 8 }}>
          <dl className="kv-list">
            {channels.map(([k, v, href]) => (
              <div key={k}>
                <dt>{k}</dt>
                <dd>{href ? <a href={href(v)} style={{ color: "var(--text-primary)" }}>{v}</a> : v}</dd>
              </div>
            ))}
          </dl>
        </div>
      </div>

      <div className="float-card" style={{ borderRadius: 18, padding: "clamp(18px,3vw,28px)" }}>
        {contact.isSuccess ? (
          <div style={{ display: "flex", flexDirection: "column", gap: 12, alignItems: "flex-start", padding: "16px 0" }}>
            <span className="done-circle" style={{ width: 40, height: 40 }}><Check size={18} /></span>
            <span style={{ fontSize: 18, fontWeight: 600 }}>Message sent</span>
            <span style={{ fontSize: 14.5, lineHeight: 1.6, color: "var(--text-muted)" }}>We&apos;ve received your message and will reply by email.</span>
            <button type="button" className="btn btn-outline btn-sm" style={{ marginTop: 4 }} onClick={() => { contact.reset(); setForm((f) => ({ ...f, message: "" })); }}>
              Send another
            </button>
          </div>
        ) : (
          <form onSubmit={handleSubmit} style={{ display: "flex", flexDirection: "column", gap: 16 }}>
            <div className="segmented is-block" role="tablist" aria-label="I am" style={{ borderRadius: 11 }}>
              {[["Teacher", "I’m a teacher"], ["Institute", "I represent an institute"]].map(([r, label]) => (
                <button key={r} type="button" role="tab" aria-selected={form.role === r} style={{ padding: 8, fontSize: 13.5, borderRadius: 9 }} onClick={() => setForm({ ...form, role: r })}>
                  {label}
                </button>
              ))}
            </div>
            <div style={{ display: "grid", gridTemplateColumns: "repeat(auto-fit, minmax(min(100%, 180px), 1fr))", gap: 14 }}>
              <div className="form-group" style={{ margin: 0 }}>
                <label className="form-label" htmlFor="c-name">Name</label>
                <input id="c-name" className="input-field" required autoComplete="name" value={form.name} onChange={set("name")} />
              </div>
              <div className="form-group" style={{ margin: 0 }}>
                <label className="form-label" htmlFor="c-email">Email</label>
                <input id="c-email" type="email" className="input-field" required autoComplete="email" value={form.email} onChange={set("email")} />
              </div>
            </div>
            <div className="form-group" style={{ margin: 0 }}>
              <label className="form-label" htmlFor="c-topic">Topic</label>
              <select id="c-topic" className="input-select" value={form.topic} onChange={set("topic")}>
                {TOPICS.map((t) => <option key={t}>{t}</option>)}
              </select>
            </div>
            <div className="form-group" style={{ margin: 0 }}>
              <label className="form-label" htmlFor="c-msg">Message</label>
              <textarea id="c-msg" className="input-field" required rows={5} placeholder="How can we help?" value={form.message} onChange={set("message")} />
            </div>
            <button type="submit" className="btn btn-black" style={{ minHeight: 44, fontSize: 14.5 }} disabled={contact.isPending}>
              {contact.isPending ? "Sending…" : "Send message"}
            </button>
          </form>
        )}
      </div>
    </section>
  );
}

function LegalPage({ title, children }) {
  return (
    <article className="fk-container" style={{ maxWidth: 760, paddingTop: "clamp(48px,7vw,88px)", paddingBottom: 96, display: "flex", flexDirection: "column", gap: 16, lineHeight: 1.7, color: "var(--text-tertiary)", fontSize: 15.5 }}>
      <span className="kicker">Legal</span>
      <h1 className="page-title" style={{ color: "var(--text-primary)", marginBottom: 8 }}>{title}</h1>
      {children}
    </article>
  );
}

export default function StaticPolicyPages({ page = "about" }) {
  const crumbs = [{ name: "Home", path: "/" }, { name: TITLES[page], path: `/${page}` }];
  const pageType = page === "about" ? "AboutPage" : page === "contact" ? "ContactPage" : "WebPage";
  useSeo({
    title: TITLES[page],
    description: DESCRIPTIONS[page],
    path: `/${page}`,
    jsonLd: [
      { "@context": "https://schema.org", "@type": pageType, name: TITLES[page], url: `${SITE_URL}/${page}`, description: DESCRIPTIONS[page] },
      breadcrumbSchema(crumbs),
    ],
  });

  if (page === "about") return <AboutPage />;
  if (page === "contact") return <ContactPage />;

  const h3 = { fontSize: 17, fontWeight: 600, color: "var(--text-primary)", marginTop: 16 };
  if (page === "privacy") {
    return (
      <LegalPage title="Privacy policy">
        <p>FacultyKart values your privacy. This policy explains how we handle your educator and institutional data.</p>
        <h3 style={h3}>1. Information collected</h3>
        <p>We collect identity credentials, contact information, educational degrees, and demo recordings strictly for hiring verification.</p>
        <h3 style={h3}>2. Data masking</h3>
        <p>Teacher phone numbers and resumes are masked by default to prevent unsolicited contact and spam.</p>
        <h3 style={h3}>3. Payments</h3>
        <p>Contact-unlock payments are processed by Razorpay. FacultyKart never sees or stores your card or UPI credentials.</p>
      </LegalPage>
    );
  }
  if (page === "terms") {
    return (
      <LegalPage title="Terms of service">
        <p>By using FacultyKart, institutes and educators agree to provide authentic information and conduct transparent hiring practices.</p>
      </LegalPage>
    );
  }
  return (
    <LegalPage title="Disclaimer">
      <p>
        FacultyKart is a hiring mediation and verification platform. We verify candidate documents and institute credentials, but final employment offers and contracts are solely between the candidate and the hiring institution.
      </p>
    </LegalPage>
  );
}
