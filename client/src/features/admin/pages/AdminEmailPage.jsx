import { useEffect, useMemo, useState } from "react";
import {
  Mail,
  Send,
  Users,
  Building,
  CheckCircle2,
  AlertTriangle,
  Terminal,
  Search,
  Inbox,
  Eye,
} from "lucide-react";
import {
  useAdminInstitutes,
  useAdminTeachers,
  useEmailBroadcast,
  useEmailBroadcasts,
  useEmailLogs,
  useEmailStatus,
  useEmailTest,
  useSubscribers,
} from "../hooks/useAdmin";
import { useAuth } from "@/features/auth/hooks/useAuth";
import {
  DashboardHeader,
  KpiCard,
} from "@/shared/components/layout/DashboardLayout";
import { RailCard, SectionHead } from "@/shared/components/ui/Rail";
import EmptyState from "@/shared/components/EmptyState";
import QueryState from "@/shared/components/QueryState";
import Modal from "@/shared/components/Modal";
import { useDocumentTitle } from "@/shared/hooks/useDocumentTitle";
import { useDebouncedValue } from "@/shared/hooks/useDebouncedValue";
import { notify } from "@/shared/utils/notify";
import { formatDate, formatDateTime } from "@/shared/utils/format";
import { useListFilter } from "@/shared/hooks/useListFilter";
import ListToolbar, {
  NoMatches,
  humanize,
} from "@/shared/components/ui/ListToolbar";

const AUDIENCES = [
  {
    value: "ALL",
    label: "All members",
    hint: "Every teacher and institute (respects opt-outs)",
    icon: Users,
  },
  {
    value: "TEACHER",
    label: "All teachers",
    hint: "Registered teachers who allow announcements",
    icon: Users,
  },
  {
    value: "INSTITUTE",
    label: "All institutes",
    hint: "Partner institutes who allow announcements",
    icon: Building,
  },
  {
    value: "SUBSCRIBERS",
    label: "Newsletter subscribers",
    hint: "People who subscribed from the website",
    icon: Inbox,
  },
  {
    value: "SELECTED",
    label: "Selected users",
    hint: "Pick individual teachers or institutes",
    icon: CheckCircle2,
  },
];

const STATUS_BADGE = {
  QUEUED: "badge-pending",
  SENDING: "badge-gold",
  COMPLETED: "badge-verified",
  FAILED: "badge-rejected",
};

function DeliveryStatus() {
  const { currentUser } = useAuth();
  const statusQuery = useEmailStatus();
  const test = useEmailTest();
  const [to, setTo] = useState(currentUser?.email || "");
  useEffect(() => {
    if (!to && currentUser?.email) setTo(currentUser.email);
  }, [currentUser?.email, to]);
  const s = statusQuery.data;

  const mode = !s
    ? null
    : s.mode === "smtp"
      ? s.connected
        ? {
            icon: CheckCircle2,
            tone: ["var(--color-brand-light)", "var(--color-brand-green)"],
            label: "Live",
            hint: "SMTP connected",
          }
        : {
            icon: AlertTriangle,
            tone: ["#FEF2F2", "#B91C1C"],
            label: "SMTP login failed",
            hint: "Check the SMTP credentials",
          }
      : s.mode === "log"
        ? {
            icon: Terminal,
            tone: ["#FFFBEB", "#B45309"],
            label: "Dev mode",
            hint: "Emails print to the server console",
          }
        : {
            icon: AlertTriangle,
            tone: ["#FEF2F2", "#B91C1C"],
            label: "Disabled",
            hint: "SMTP is not configured",
          };

  return (
    <RailCard title="Delivery status">
      <QueryState query={statusQuery} loadingLabel="Checking email connection" skeleton="kv">
        {s && mode && (
          <>
            <div style={{ display: "flex", gap: 10, alignItems: "center" }}>
              <span
                className="maint-row-icon"
                style={{ background: mode.tone[0], color: mode.tone[1] }}
              >
                <mode.icon size={15} aria-hidden="true" />
              </span>
              <span
                style={{ display: "flex", flexDirection: "column", gap: 1 }}
              >
                <strong style={{ fontSize: 14, fontWeight: 600 }}>
                  {mode.label}
                </strong>
                <span style={{ fontSize: 12.5, color: "var(--text-muted)" }}>
                  {mode.hint}
                </span>
              </span>
            </div>
            <dl className="kv-list">
              <div>
                <dt>Sender</dt>
                <dd style={{ wordBreak: "break-all", fontSize: 13 }}>
                  {s.from}
                </dd>
              </div>
              <div>
                <dt>Sign-up OTP</dt>
                <dd>{s.signupOtpRequired ? "Required" : "Off"}</dd>
              </div>
              <div>
                <dt>In queue</dt>
                <dd className="mono" style={{ fontSize: 13 }}>
                  {s.queued}
                </dd>
              </div>
            </dl>
            {s.aliases && (
              <p
                style={{
                  fontSize: 12,
                  color: "var(--text-faint)",
                  lineHeight: 1.5,
                  margin: 0,
                  wordBreak: "break-word",
                }}
              >
                Aliases:{" "}
                {[
                  s.aliases.noReply,
                  s.aliases.info,
                  s.aliases.contact,
                  s.aliases.support,
                ]
                  .filter(Boolean)
                  .join(" · ")}
              </p>
            )}
            {s.error && (
              <p
                style={{
                  color: "var(--color-error)",
                  fontSize: 12.5,
                  margin: 0,
                  wordBreak: "break-word",
                }}
              >
                {s.error}
              </p>
            )}
            <form
              onSubmit={(e) => {
                e.preventDefault();
                test.mutate(to, {
                  onSuccess: (res) => notify.success(res.message),
                  onError: (error) =>
                    notify.apiError(error, "Test email failed"),
                });
              }}
              style={{ display: "flex", flexDirection: "column", gap: 8 }}
            >
              <label htmlFor="test-to" className="form-label">
                Send a test email
              </label>
              <input
                id="test-to"
                type="email"
                className="input-field"
                value={to}
                onChange={(e) => setTo(e.target.value)}
                placeholder="you@example.com"
                required
              />
              <button
                type="submit"
                className="btn btn-outline btn-sm"
                disabled={test.isPending}
              >
                <Send size={14} aria-hidden="true" />{" "}
                {test.isPending ? "Sending…" : "Send test"}
              </button>
            </form>
          </>
        )}
      </QueryState>
    </RailCard>
  );
}

function RecipientPicker({ selected, onChange }) {
  const [tab, setTab] = useState("teachers");
  const [search, setSearch] = useState("");
  const q = useDebouncedValue(search.trim().toLowerCase(), 200);
  const teachersQuery = useAdminTeachers();
  const institutesQuery = useAdminInstitutes();

  const people = useMemo(() => {
    const source =
      tab === "teachers"
        ? (teachersQuery.data || []).map((t) => ({
            id: t.id,
            name: t.name,
            email: t.email,
            meta: t.primary_subject,
          }))
        : (institutesQuery.data || []).map((i) => ({
            id: i.id,
            name: i.institute_name,
            email: i.email,
            meta: i.city,
          }));
    return source.filter(
      (p) =>
        p.email &&
        (!q ||
          [p.name, p.email, p.meta].some((v) =>
            (v || "").toLowerCase().includes(q),
          )),
    );
  }, [tab, q, teachersQuery.data, institutesQuery.data]);

  const query = tab === "teachers" ? teachersQuery : institutesQuery;
  const allVisibleSelected =
    people.length > 0 && people.every((p) => selected.has(p.id));

  const toggle = (id) => {
    const next = new Set(selected);
    if (next.has(id)) next.delete(id);
    else next.add(id);
    onChange(next);
  };

  const toggleAllVisible = () => {
    const next = new Set(selected);
    people.forEach((p) =>
      allVisibleSelected ? next.delete(p.id) : next.add(p.id),
    );
    onChange(next);
  };

  return (
    <div
      style={{
        border: "1px solid var(--color-border-input)",
        borderRadius: "var(--radius-card)",
        padding: "0.75rem",
        marginBottom: "1.25rem",
      }}
    >
      <div
        style={{
          display: "flex",
          gap: "0.5rem",
          flexWrap: "wrap",
          marginBottom: "0.75rem",
          alignItems: "center",
        }}
      >
        <div className="segmented" role="tablist" style={{ flex: "1 1 240px" }}>
          {[
            ["teachers", "Teachers"],
            ["institutes", "Institutes"],
          ].map(([id, label]) => (
            <button
              key={id}
              type="button"
              role="tab"
              aria-selected={tab === id}
              onClick={() => setTab(id)}
            >
              {label}
            </button>
          ))}
        </div>
        <span className="badge badge-verified">{selected.size} selected</span>
        {selected.size > 0 && (
          <button
            type="button"
            className="btn btn-sm btn-dark-outline"
            onClick={() => onChange(new Set())}
          >
            Clear
          </button>
        )}
      </div>

      <div className="input-icon-wrap" style={{ marginBottom: "0.5rem" }}>
        <Search size={16} aria-hidden="true" />
        <input
          type="search"
          className="input-field"
          placeholder="Search"
          value={search}
          onChange={(e) => setSearch(e.target.value)}
          aria-label="Search recipients"
        />
      </div>

      <QueryState query={query} loadingLabel="Loading users..." skeleton="list">
        {people.length === 0 ? (
          <p
            style={{
              fontSize: "0.88rem",
              color: "var(--text-secondary)",
              padding: "0.5rem",
            }}
          >
            No users match.
          </p>
        ) : (
          <>
            <label
              style={{
                display: "flex",
                alignItems: "center",
                gap: "0.5rem",
                padding: "0.5rem 0.5rem",
                fontSize: "0.85rem",
                fontWeight: 600,
                cursor: "pointer",
              }}
            >
              <input
                type="checkbox"
                checked={allVisibleSelected}
                onChange={toggleAllVisible}
              />{" "}
              Select all {people.length} shown
            </label>
            <ul
              style={{
                listStyle: "none",
                maxHeight: "260px",
                overflowY: "auto",
                display: "grid",
                gap: "2px",
              }}
            >
              {people.map((p) => (
                <li key={p.id}>
                  <label
                    style={{
                      display: "flex",
                      alignItems: "center",
                      gap: "0.75rem",
                      padding: "0.5rem",
                      borderRadius: "8px",
                      cursor: "pointer",
                      background: selected.has(p.id)
                        ? "var(--color-brand-light-tint)"
                        : "transparent",
                    }}
                  >
                    <input
                      type="checkbox"
                      checked={selected.has(p.id)}
                      onChange={() => toggle(p.id)}
                    />
                    <span style={{ minWidth: 0, flex: 1 }}>
                      <span
                        style={{
                          display: "block",
                          fontWeight: 600,
                          fontSize: "0.9rem",
                        }}
                      >
                        {p.name}
                      </span>
                      <span
                        style={{
                          display: "block",
                          fontSize: "0.78rem",
                          color: "var(--text-secondary)",
                          overflow: "hidden",
                          textOverflow: "ellipsis",
                          whiteSpace: "nowrap",
                        }}
                      >
                        {p.email}
                        {p.meta ? ` · ${p.meta}` : ""}
                      </span>
                    </span>
                  </label>
                </li>
              ))}
            </ul>
          </>
        )}
      </QueryState>
    </div>
  );
}

/** Approximate inbox preview using the same structure as the server template. */
function EmailPreview({ subject, message, ctaLabel }) {
  return (
    <div
      style={{
        background: "#FAFAFA",
        border: "1px solid var(--border-color)",
        borderRadius: 14,
        padding: 16,
        position: "sticky",
        top: 72,
      }}
    >
      <div
        style={{
          background: "#fff",
          border: "1px solid var(--border-color)",
          borderRadius: 12,
          overflow: "hidden",
        }}
      >
        <div
          style={{
            padding: "14px 18px",
            borderBottom: "1px solid #F4F4F5",
            display: "flex",
            alignItems: "center",
            gap: 8,
          }}
        >
          <img src="/logo.png" alt="" aria-hidden="true" style={{ height: 22, width: "auto" }} />
          <span
            style={{
              fontWeight: 600,
              fontSize: 14.5,
              letterSpacing: "-0.02em",
            }}
          >
            FacultyKart
          </span>
        </div>
        <div style={{ padding: "18px 18px 6px" }}>
          <div
            style={{
              fontWeight: 600,
              fontSize: 18,
              letterSpacing: "-0.02em",
              marginBottom: 12,
            }}
          >
            {subject || "Your subject line"}
          </div>
          <p
            style={{
              whiteSpace: "pre-line",
              maxHeight: 300,
              overflowY: "auto",
              overflowWrap: "anywhere",
              fontSize: 14,
              lineHeight: 1.6,
              color: "var(--text-tertiary)",
              marginBottom: 16,
            }}
          >
            Hi [Recipient Name],
            {"\n\n"}
            {message || "Your message will appear here."}
          </p>
          {ctaLabel && (
            <span
              className="btn btn-primary btn-sm"
              style={{ pointerEvents: "none", marginBottom: 14 }}
            >
              {ctaLabel}
            </span>
          )}
        </div>
      </div>
      <p
        style={{
          fontSize: 12,
          color: "var(--text-faint)",
          textAlign: "center",
          marginTop: 10,
        }}
      >
        Each email is personalised with the recipient's first name and includes
        an unsubscribe or preferences link.
      </p>
    </div>
  );
}

function Composer() {
  const broadcast = useEmailBroadcast();
  const [audience, setAudience] = useState("TEACHER");
  const [fromEmail, setFromEmail] = useState("info@facultykart.in");
  const [selected, setSelected] = useState(() => new Set());
  const [subject, setSubject] = useState("");
  const [message, setMessage] = useState("");
  const [ctaLabel, setCtaLabel] = useState("");
  const [ctaUrl, setCtaUrl] = useState("");
  const [confirming, setConfirming] = useState(false);

  const audienceInfo = AUDIENCES.find((a) => a.value === audience);

  const validate = () => {
    if (audience === "SELECTED" && selected.size === 0)
      return "Select at least one recipient.";
    if (subject.trim().length < 3) return "Please enter an email subject.";
    if (message.trim().length < 5) return "Please write the email message.";
    if (Boolean(ctaLabel.trim()) !== Boolean(ctaUrl.trim()))
      return "Add both a button label and a button link, or neither.";
    if (ctaUrl.trim() && !/^https?:\/\//i.test(ctaUrl.trim()))
      return "The button link must start with http:// or https://";
    return null;
  };

  const send = () =>
    broadcast.mutate(
      {
        audience,
        fromEmail,
        userIds: audience === "SELECTED" ? [...selected] : undefined,
        subject: subject.trim(),
        message: message.trim(),
        ctaLabel: ctaLabel.trim() || undefined,
        ctaUrl: ctaUrl.trim() || undefined,
      },
      {
        onSuccess: (res) => {
          notify.success(res.message);
          setConfirming(false);
          setSubject("");
          setMessage("");
          setCtaLabel("");
          setCtaUrl("");
          setSelected(new Set());
        },
        onError: (error) => {
          setConfirming(false);
          notify.apiError(error, "Broadcast failed.");
        },
      },
    );

  return (
    <div className="card">
      <div className="grid grid-cols-1 gap-6 xl:grid-cols-[1.3fr_1fr]">
        <form
          onSubmit={(e) => {
            e.preventDefault();
            const problem = validate();
            if (problem) return notify.error(problem);
            setConfirming(true);
          }}
        >
          <fieldset style={{ border: "none", marginBottom: "1.25rem" }}>
            <legend className="form-label" style={{ marginBottom: "0.5rem" }}>
              Audience
            </legend>
            <div
              role="radiogroup"
              aria-label="Audience"
              style={{
                display: "grid",
                gridTemplateColumns:
                  "repeat(auto-fill, minmax(min(170px, 100%), 1fr))",
                gap: "0.5rem",
              }}
            >
              {AUDIENCES.map(({ value, label, icon: Icon }) => (
                <button
                  key={value}
                  type="button"
                  role="radio"
                  aria-checked={audience === value}
                  className="option-card"
                  onClick={() => setAudience(value)}
                  style={{
                    display: "flex",
                    alignItems: "center",
                    gap: "0.5rem",
                    textAlign: "left",
                    padding: "0.75rem 0.75rem",
                  }}
                >
                  <Icon
                    size={17}
                    color="var(--color-brand-green)"
                    aria-hidden="true"
                  />
                  <span style={{ fontWeight: 600, fontSize: "0.88rem" }}>
                    {label}
                  </span>
                </button>
              ))}
            </div>
            <p className="form-hint" style={{ marginTop: "0.5rem" }}>
              {audienceInfo?.hint}
            </p>
          </fieldset>

          {audience === "SELECTED" && (
            <RecipientPicker selected={selected} onChange={setSelected} />
          )}

          <div className="form-group">
            <label className="form-label" htmlFor="eb-from">
              Send from alias
            </label>
            <select
              id="eb-from"
              className="input-select"
              style={{ width: "100%" }}
              value={fromEmail}
              onChange={(e) => setFromEmail(e.target.value)}
            >
              <option value="info@facultykart.in">
                info@facultykart.in (Announcements, Newsletters &amp; Job
                Alerts)
              </option>
              <option value="contact@facultykart.in">
                contact@facultykart.in (General &amp; Institute Inquiries)
              </option>
              <option value="support@facultykart.in">
                support@facultykart.in (Candidate &amp; KYC Support)
              </option>
              <option value="no-reply@facultykart.in">
                no-reply@facultykart.in (Automated System Notices)
              </option>
            </select>
          </div>

          <div className="form-group">
            <label className="form-label" htmlFor="eb-subject">
              Subject
            </label>
            <input
              id="eb-subject"
              type="text"
              className="input-field"
              maxLength={200}
              placeholder="e.g. 40 new NEET Biology vacancies this week"
              value={subject}
              onChange={(e) => setSubject(e.target.value)}
            />
          </div>

          <div className="form-group">
            <label className="form-label" htmlFor="eb-message">
              Message
            </label>
            <textarea
              id="eb-message"
              className="input-field"
              rows={7}
              maxLength={10000}
              placeholder={
                "Write your announcement.\n\nLeave a blank line between paragraphs."
              }
              value={message}
              onChange={(e) => setMessage(e.target.value)}
            />
            <span className="form-hint">
              {message.length.toLocaleString("en-IN")} / 10,000 characters ·
              plain text, links are kept as typed
            </span>
          </div>

          <div className="grid grid-cols-1 gap-x-4 sm:grid-cols-2">
            <div className="form-group">
              <label className="form-label" htmlFor="eb-cta-label">
                Button label (optional)
              </label>
              <input
                id="eb-cta-label"
                type="text"
                className="input-field"
                maxLength={60}
                placeholder="e.g. Browse vacancies"
                value={ctaLabel}
                onChange={(e) => setCtaLabel(e.target.value)}
              />
            </div>
            <div className="form-group">
              <label className="form-label" htmlFor="eb-cta-url">
                Button link (optional)
              </label>
              <input
                id="eb-cta-url"
                type="url"
                className="input-field"
                placeholder="https://facultykart.in/careers"
                value={ctaUrl}
                onChange={(e) => setCtaUrl(e.target.value)}
              />
            </div>
          </div>

          <button
            type="submit"
            className="btn btn-primary"
            style={{ width: "100%" }}
            disabled={broadcast.isPending}
          >
            <Send size={16} aria-hidden="true" /> Review & send
          </button>
        </form>

        <div>
          <div
            className="form-label"
            style={{
              marginBottom: "0.5rem",
              display: "flex",
              alignItems: "center",
              gap: "0.5rem",
            }}
          >
            <Eye size={15} aria-hidden="true" /> Preview
          </div>
          <EmailPreview
            subject={subject}
            message={message}
            ctaLabel={ctaLabel}
          />
        </div>
      </div>

      {confirming && (
        <Modal
          title="Send this email?"
          onClose={() => !broadcast.isPending && setConfirming(false)}
          maxWidth="460px"
        >
          <p style={{ marginBottom: "1rem", color: "var(--text-secondary)" }}>
            <strong style={{ color: "var(--text-primary)" }}>
              “{subject.trim()}”
            </strong>{" "}
            will be sent to{" "}
            <strong style={{ color: "var(--text-primary)" }}>
              {audience === "SELECTED"
                ? `${selected.size} selected user${selected.size === 1 ? "" : "s"}`
                : audienceInfo?.label.toLowerCase()}
            </strong>
            . This can't be undone.
          </p>
          <div style={{ display: "flex", gap: "0.75rem", flexWrap: "wrap" }}>
            <button
              type="button"
              className="btn btn-dark-outline"
              style={{ flex: 1 }}
              onClick={() => setConfirming(false)}
              disabled={broadcast.isPending}
            >
              Cancel
            </button>
            <button
              type="button"
              className="btn btn-primary"
              style={{ flex: 1 }}
              onClick={send}
              disabled={broadcast.isPending}
            >
              <Send size={16} aria-hidden="true" />{" "}
              {broadcast.isPending ? "Queuing…" : "Send now"}
            </button>
          </div>
        </Modal>
      )}
    </div>
  );
}

function CampaignHistory() {
  const query = useEmailBroadcasts();
  const campaigns = query.data || [];
  const campFilter = useListFilter(campaigns, {
    search: (c) => [c.subject, c.created_by_email].join(" "),
    fields: { audience: (c) => c.audience, status: (c) => c.status },
  });
  return (
    <div className="card">
      <div className="card-header">
        <h3 className="card-title">Recent campaigns</h3>
      </div>
      <QueryState query={query} loadingLabel="Loading campaigns...">
        <ListToolbar
          filter={campFilter}
          placeholder="Search subject"
          label="campaigns"
          selects={[
            { key: "audience", label: "Audiences", format: humanize },
            { key: "status", label: "Statuses", format: humanize },
          ]}
        />
        <NoMatches filter={campFilter} />
        {campaigns.length === 0 ? (
          <EmptyState
            bare
            icon={Mail}
            iconSize={24}
            title="No email campaigns yet"
          >
            Broadcasts you send will appear here with live delivery counts.
          </EmptyState>
        ) : (
          <div
            className="table-responsive scroll-box"
            style={{ "--scroll-h": "420px" }}
          >
            <table className="data-table">
              <thead>
                <tr>
                  <th>Sent</th>
                  <th>Subject</th>
                  <th>Audience</th>
                  <th>Recipients</th>
                  <th>Delivered</th>
                  <th>Failed</th>
                  <th>Status</th>
                </tr>
              </thead>
              <tbody>
                {campFilter.filtered.map((c) => (
                  <tr key={c.id}>
                    <td style={{ whiteSpace: "nowrap" }}>
                      {formatDateTime(c.created_at)}
                    </td>
                    <td>
                      <strong>{c.subject}</strong>
                    </td>
                    <td>
                      <span className="badge badge-role">
                        {AUDIENCES.find((a) => a.value === c.audience)?.label ||
                          c.audience}
                      </span>
                    </td>
                    <td>{c.recipients_count}</td>
                    <td>{c.sent_count}</td>
                    <td
                      style={{
                        color: c.failed_count
                          ? "var(--color-error)"
                          : undefined,
                      }}
                    >
                      {c.failed_count}
                    </td>
                    <td>
                      <span
                        className={`badge ${STATUS_BADGE[c.status] || "badge-role"}`}
                      >
                        {c.status}
                      </span>
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        )}
      </QueryState>
    </div>
  );
}

function Subscribers() {
  const query = useSubscribers();
  const items = query.data?.items || [];
  const subFilter = useListFilter(items, {
    search: (x) => x.email,
    fields: { status: (x) => x.status, role: (x) => x.role },
  });
  const active = query.data?.subscribed ?? 0;
  return (
    <RailCard title={`Newsletter subscribers · ${active} active`}>
      <QueryState query={query} loadingLabel="Loading subscribers" skeleton="list">
        <ListToolbar
          filter={subFilter}
          placeholder="Search email"
          label="subscribers"
          compact
          selects={[
            { key: "status", label: "Statuses", format: humanize },
            { key: "role", label: "Roles", format: humanize },
          ]}
        />
        <NoMatches filter={subFilter} />
        {items.length === 0 ? (
          <span
            style={{
              display: "flex",
              alignItems: "center",
              gap: 10,
              fontSize: 13.5,
              color: "var(--text-muted)",
            }}
          >
            <span
              className="maint-row-icon"
              style={{ background: "#F4F4F5", color: "var(--text-muted)" }}
            >
              <Inbox size={15} aria-hidden="true" />
            </span>
            No subscribers yet. Visitors subscribe from the site footer.
          </span>
        ) : (
          <ul className="subs-list" aria-label="Subscribers">
            {subFilter.filtered.slice(0, 300).map((s) => (
              <li key={s.id}>
                <span
                  style={{
                    display: "flex",
                    flexDirection: "column",
                    gap: 2,
                    minWidth: 0,
                  }}
                >
                  <span
                    style={{
                      fontSize: 13.5,
                      fontWeight: 500,
                      wordBreak: "break-all",
                    }}
                  >
                    {s.email}
                  </span>
                  <span style={{ fontSize: 12, color: "var(--text-muted)" }}>
                    {[
                      s.role &&
                        s.role.charAt(0) + s.role.slice(1).toLowerCase(),
                      formatDate(s.subscribed_at),
                    ]
                      .filter(Boolean)
                      .join(" · ")}
                  </span>
                </span>
                <span
                  className="status-dot"
                  data-tone={s.status === "SUBSCRIBED" ? "green" : "amber"}
                  style={{ fontSize: 12 }}
                >
                  {s.status === "SUBSCRIBED" ? "Active" : "Left"}
                </span>
              </li>
            ))}
          </ul>
        )}
      </QueryState>
    </RailCard>
  );
}

function DeliveryLogs() {
  const query = useEmailLogs();
  const logs = query.data || [];
  const logFilter = useListFilter(logs, {
    search: (l) => [l.to_email, l.subject, l.error].join(" "),
    fields: { status: (l) => l.status, template: (l) => l.template },
  });
  return (
    <div>
      <SectionHead
        title={`Recent delivery logs${logs.length ? ` · ${logs.length}` : ""}`}
      />
      <QueryState query={query} loadingLabel="Loading delivery logs...">
        <ListToolbar
          filter={logFilter}
          placeholder="Search recipient or subject"
          label="emails"
          compact
          selects={[
            { key: "status", label: "Statuses", format: humanize },
            { key: "template", label: "Templates" },
          ]}
        />
        <NoMatches filter={logFilter} />
        {logs.length === 0 ? (
          <EmptyState icon={Mail} iconSize={24} title="No email logs yet">
            Every transactional and broadcast email attempt is logged here.
          </EmptyState>
        ) : (
          <div
            className="table-responsive scroll-box"
            style={{ "--scroll-h": "420px" }}
          >
            <table className="data-table">
              <thead>
                <tr>
                  <th>Time</th>
                  <th>Recipient</th>
                  <th>Template</th>
                  <th>Subject</th>
                  <th>Status</th>
                  <th>Details</th>
                </tr>
              </thead>
              <tbody>
                {logFilter.filtered.map((l) => (
                  <tr key={l.id}>
                    <td style={{ whiteSpace: "nowrap" }}>
                      {formatDateTime(l.created_at)}
                    </td>
                    <td style={{ whiteSpace: "nowrap" }}>{l.to_email}</td>
                    <td>
                      <span className="badge badge-role">{l.template}</span>
                    </td>
                    <td>{l.subject}</td>
                    <td>
                      <span
                        className={`badge ${l.status === "SENT" ? "badge-verified" : l.status === "FAILED" ? "badge-rejected" : "badge-pending"}`}
                      >
                        {l.status}
                      </span>
                    </td>
                    <td
                      style={{
                        fontSize: "0.8rem",
                        color: l.error
                          ? "var(--color-error)"
                          : "var(--text-secondary)",
                      }}
                    >
                      {l.error || "Delivered"}
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        )}
      </QueryState>
    </div>
  );
}

export default function AdminEmailPage() {
  useDocumentTitle("Email center");
  const { data: campaigns = [] } = useEmailBroadcasts();
  const { data: subs } = useSubscribers();
  const delivered = campaigns.reduce((sum, c) => sum + (c.sent_count || 0), 0);

  return (
    <div>
      <DashboardHeader
        title="Email center"
        subtitle="Broadcast emails to members or subscribers and monitor delivery"
      />

      <div className="dash-rows">
        <div className="span-all">
          <div className="kpi-grid" style={{ marginBottom: 0 }}>
            <KpiCard label="Campaigns" value={campaigns.length} />
            <KpiCard
              label="Emails delivered"
              value={delivered.toLocaleString("en-IN")}
            />
            <KpiCard label="Subscribers" value={subs?.subscribed ?? "—"} />
          </div>
        </div>

        {/* Row: composer | delivery status + subscribers */}
        <div className="dash-cell">
          <div>
            <SectionHead title="Compose email broadcast" />
            <Composer />
          </div>
        </div>
        <div className="dash-cell">
          <DeliveryStatus />
          <Subscribers />
        </div>

        <div
          className="span-all"
          style={{ display: "flex", flexDirection: "column", gap: 24 }}
        >
          <CampaignHistory />
          <DeliveryLogs />
        </div>
      </div>
    </div>
  );
}
