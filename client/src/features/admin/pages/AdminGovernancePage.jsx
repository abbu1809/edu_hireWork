import { useEffect, useState } from "react";
import { Send, Inbox, ScrollText, Wrench, Globe, Reply } from "lucide-react";
import Modal from "@/shared/components/Modal";
import { initialsOf } from "@/shared/utils/subject";
import { useConfirm } from "@/shared/components/ConfirmDialog";
import {
  useAdminAuditLogs,
  useAdminInquiries,
  useBroadcast,
  useUpdateInquiry,
  useUpdateSetting,
} from "../hooks/useAdmin";
import { usePlatformSettings } from "@/features/site/hooks/useSite";
import { DashboardHeader } from "@/shared/components/layout/DashboardLayout";
import { SectionHead } from "@/shared/components/ui/Rail";
import EmptyState from "@/shared/components/EmptyState";
import QueryState from "@/shared/components/QueryState";
import { useDocumentTitle } from "@/shared/hooks/useDocumentTitle";
import { notify } from "@/shared/utils/notify";
import { formatDate, formatDateTime } from "@/shared/utils/format";
import ActiveSessions from "@/features/auth/components/ActiveSessions";
import { usePaged } from "@/shared/hooks/useListWindow";
import Pager from "@/shared/components/ui/Pager";
import { useListFilter } from "@/shared/hooks/useListFilter";
import ListToolbar, {
  NoMatches,
  humanize,
} from "@/shared/components/ui/ListToolbar";

const INQUIRY_LABEL = {
  NEW: "New",
  IN_PROGRESS: "In progress",
  RESOLVED: "Resolved",
};
const INQUIRY_TONE = { NEW: "amber", IN_PROGRESS: "blue", RESOLVED: "green" };

/** Contact-form messages are sent as "[Topic] message"; split them for display. */
const splitInquiry = (message = "") => {
  const m = String(message).match(/^\[([^\]]{1,60})\]\s*([\s\S]*)$/);
  return m ? { topic: m[1], body: m[2] } : { topic: "", body: String(message) };
};

export default function AdminGovernancePage() {
  useDocumentTitle("Governance & broadcast");
  const broadcast = useBroadcast();
  const inquiriesQuery = useAdminInquiries();
  const auditQuery = useAdminAuditLogs();
  const updateInquiry = useUpdateInquiry();
  const [openInquiryId, setOpenInquiryId] = useState(null);
  const { data: settings } = usePlatformSettings();
  const updateSetting = useUpdateSetting();
  const confirm = useConfirm();

  const isMaintenance =
    settings?.maintenance_mode === true ||
    settings?.maintenance_mode === "true";
  const [maintenanceMsg, setMaintenanceMsg] = useState("");

  useEffect(() => {
    if (typeof settings?.maintenance_message === "string") {
      setMaintenanceMsg(settings.maintenance_message);
    }
  }, [settings?.maintenance_message]);

  const handleToggleMaintenance = async () => {
    const next = !isMaintenance;
    if (next) {
      const ok = await confirm({
        title: "Turn on maintenance mode?",
        message:
          "Visitors, teachers and institutes will see the maintenance page and can't use the site until you turn it off. Admins keep full access.",
        confirmLabel: "Turn on",
        tone: "danger",
      });
      if (!ok) return;
    }
    updateSetting.mutate(
      {
        key: "maintenance_mode",
        value: next,
        description: "When true, only admins can access the platform",
      },
      {
        onSuccess: () =>
          notify.success(
            next
              ? "Maintenance mode on. Only admins can use the site"
              : "Maintenance mode off. The site is live",
          ),
        onError: (error) =>
          notify.apiError(error, "Could not update maintenance mode"),
      },
    );
  };

  const handleSaveMaintenanceMessage = (e) => {
    e.preventDefault();
    updateSetting.mutate(
      {
        key: "maintenance_message",
        value:
          maintenanceMsg.trim() ||
          "FacultyKart is currently undergoing scheduled maintenance. We will be back shortly.",
        description: "Message shown to visitors during maintenance",
      },
      {
        onSuccess: () => notify.success("Maintenance message updated"),
        onError: (error) =>
          notify.apiError(error, "Could not update the maintenance message"),
      },
    );
  };

  const [target, setTarget] = useState("TEACHER");
  const [title, setTitle] = useState("");
  const [message, setMessage] = useState("");

  const handleBroadcast = (e) => {
    e.preventDefault();
    if (!message.trim())
      return notify.error("Please type an announcement message.");
    broadcast.mutate(
      {
        targetRole: target,
        title: title.trim() || undefined,
        message: message.trim(),
      },
      {
        onSuccess: (result) => {
          notify.success(
            `Broadcast delivered to ${result?.count ?? 0} user(s).`,
          );
          setTitle("");
          setMessage("");
        },
        onError: (error) => notify.apiError(error, "Broadcast failed."),
      },
    );
  };

  const inquiries = inquiriesQuery.data || [];
  const openInquiry = openInquiryId
    ? inquiries.find((q) => q.id === openInquiryId)
    : null;
  const logs = auditQuery.data || [];
  const inqFilter = useListFilter(inquiries, {
    search: (q) => [q.name, q.email, q.message].join(" "),
    fields: { status: (q) => q.status, role: (q) => q.role },
  });
  const logFilter = useListFilter(logs, {
    search: (l) =>
      [l.performed_by_email, l.reason, l.notes, l.action].join(" "),
    fields: { entity: (l) => l.entity_type, action: (l) => l.action },
  });
  const logPage = usePaged(logFilter.filtered, 20, logFilter.key);

  return (
    <div>
      <DashboardHeader
        title="Governance"
        subtitle="Maintenance mode, announcements, contact inquiries and the audit log"
      />

      <div className="dash-rows">
        {/* Row: inquiries | maintenance */}
        <div className="dash-cell">
          <div>
            <SectionHead title="Contact inquiries" />
            <ListToolbar
              filter={inqFilter}
              placeholder="Search name, email or message"
              label="inquiries"
              segment={{
                key: "status",
                label: "Status",
                options: [
                  ["", "All"],
                  ["NEW", "New"],
                  ["IN_PROGRESS", "In progress"],
                  ["RESOLVED", "Resolved"],
                ],
              }}
              selects={[{ key: "role", label: "Roles" }]}
            />
            <NoMatches filter={inqFilter} />
            <div
              className="list-box scroll-box"
              style={{ "--scroll-h": "520px" }}
            >
              <QueryState
                query={inquiriesQuery}
                loadingLabel="Loading inquiries" skeleton="list"
              >
                {inquiries.length === 0 ? (
                  <div
                    style={{
                      padding: "48px 20px",
                      textAlign: "center",
                      display: "flex",
                      flexDirection: "column",
                      alignItems: "center",
                      gap: 8,
                    }}
                  >
                    <span
                      className="maint-row-icon"
                      style={{
                        background: "#F4F4F5",
                        color: "var(--text-muted)",
                      }}
                    >
                      <Inbox size={16} aria-hidden="true" />
                    </span>
                    <span style={{ fontSize: 15, fontWeight: 600 }}>
                      No inquiries yet
                    </span>
                    <span
                      style={{ fontSize: 13.5, color: "var(--text-muted)" }}
                    >
                      Messages sent from the Contact page appear here.
                    </span>
                  </div>
                ) : (
                  inqFilter.filtered.map((q) => {
                    const { topic, body } = splitInquiry(q.message);
                    return (
                      <button
                        key={q.id}
                        type="button"
                        className="list-box-row inquiry-row"
                        onClick={() => setOpenInquiryId(q.id)}
                        aria-label={`Open inquiry from ${q.name}`}
                      >
                        <span className="inquiry-avatar" aria-hidden="true">
                          {initialsOf(q.name, "?")}
                        </span>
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
                              display: "flex",
                              gap: 8,
                              alignItems: "baseline",
                              minWidth: 0,
                            }}
                          >
                            <span
                              style={{
                                fontSize: 14,
                                fontWeight: q.status === "NEW" ? 600 : 500,
                                whiteSpace: "nowrap",
                                overflow: "hidden",
                                textOverflow: "ellipsis",
                              }}
                            >
                              {q.name}
                            </span>
                            {q.role && (
                              <span
                                style={{
                                  fontSize: 12.5,
                                  color: "var(--text-muted)",
                                  flexShrink: 0,
                                }}
                              >
                                {q.role}
                              </span>
                            )}
                          </span>
                          <span className="inquiry-preview">
                            {topic && (
                              <span className="inquiry-topic">{topic}</span>
                            )}
                            {body}
                          </span>
                        </span>
                        <span
                          style={{
                            display: "flex",
                            flexDirection: "column",
                            alignItems: "flex-end",
                            gap: 4,
                            flexShrink: 0,
                          }}
                        >
                          <span
                            className="status-dot"
                            data-tone={INQUIRY_TONE[q.status]}
                            style={{ fontSize: 12 }}
                          >
                            {INQUIRY_LABEL[q.status] || q.status}
                          </span>
                          <span
                            style={{ fontSize: 12, color: "var(--text-faint)" }}
                          >
                            {formatDate(q.created_at)}
                          </span>
                        </span>
                      </button>
                    );
                  })
                )}
              </QueryState>
            </div>
          </div>
        </div>
        <div className="dash-cell">
          <div>
            <SectionHead title="Maintenance mode" />
            <div className={`maint-control${isMaintenance ? " is-on" : ""}`}>
              <div className="maint-control-status">
                <span
                  className="maint-row-icon"
                  style={
                    isMaintenance
                      ? { background: "#FEF2F2", color: "#B91C1C" }
                      : {
                          background: "var(--color-brand-light)",
                          color: "var(--color-brand-green)",
                        }
                  }
                >
                  {isMaintenance ? (
                    <Wrench size={16} aria-hidden="true" />
                  ) : (
                    <Globe size={16} aria-hidden="true" />
                  )}
                </span>
                <span
                  style={{
                    display: "flex",
                    flexDirection: "column",
                    gap: 2,
                    flex: 1,
                    minWidth: 0,
                  }}
                >
                  <strong style={{ fontSize: 14, fontWeight: 600 }}>
                    {isMaintenance ? "Maintenance is on" : "Site is live"}
                  </strong>
                  <span
                    style={{
                      fontSize: 12.5,
                      color: "var(--text-muted)",
                      lineHeight: 1.45,
                    }}
                  >
                    {isMaintenance
                      ? "Visitors see the maintenance page. Admins keep full access."
                      : "Everyone can use FacultyKart normally."}
                  </span>
                </span>
                <input
                  type="checkbox"
                  role="switch"
                  className="switch"
                  aria-label="Maintenance mode"
                  checked={isMaintenance}
                  disabled={updateSetting.isPending}
                  onChange={handleToggleMaintenance}
                />
              </div>

              <div className="maint-preview" aria-label="What visitors see">
                <span className="maint-preview-label">What visitors see</span>
                <span
                  style={{
                    display: "inline-flex",
                    alignItems: "center",
                    gap: 6,
                    fontSize: 11.5,
                    fontWeight: 500,
                    color: "var(--text-tertiary)",
                  }}
                >
                  <span
                    className="maint-dot"
                    style={{ width: 6, height: 6 }}
                    aria-hidden="true"
                  />{" "}
                  Scheduled maintenance
                </span>
                <strong
                  style={{
                    fontSize: 15,
                    fontWeight: 600,
                    letterSpacing: "-0.02em",
                  }}
                >
                  We&apos;ll be back shortly
                </strong>
                <span
                  style={{
                    fontSize: 12.5,
                    color: "var(--text-muted)",
                    lineHeight: 1.5,
                  }}
                >
                  {maintenanceMsg.trim() ||
                    "FacultyKart is undergoing scheduled maintenance. We'll be back shortly."}
                </span>
              </div>

              <form
                onSubmit={handleSaveMaintenanceMessage}
                style={{ display: "flex", flexDirection: "column", gap: 8 }}
              >
                <label className="form-label" htmlFor="maint-msg">
                  Message for visitors
                </label>
                <textarea
                  id="maint-msg"
                  className="input-field"
                  rows={3}
                  maxLength={280}
                  placeholder="FacultyKart is undergoing scheduled maintenance. We'll be back shortly."
                  value={maintenanceMsg}
                  onChange={(e) => setMaintenanceMsg(e.target.value)}
                />
                <span
                  style={{
                    display: "flex",
                    justifyContent: "space-between",
                    alignItems: "center",
                    gap: 8,
                  }}
                >
                  <span
                    className="mono"
                    style={{ fontSize: 11.5, color: "var(--text-faint)" }}
                  >
                    {maintenanceMsg.length}/280
                  </span>
                  <button
                    type="submit"
                    className="btn btn-outline btn-sm"
                    disabled={updateSetting.isPending}
                  >
                    Save message
                  </button>
                </span>
              </form>
            </div>
          </div>
        </div>

        {/* Row: audit log | broadcast + sessions */}
        <div className="dash-cell">
          <div>
            <SectionHead title="Verification audit log" />
            <div className="card">
              <QueryState
                query={auditQuery}
                loadingLabel="Loading audit log..."
              >
                <ListToolbar
                  filter={logFilter}
                  placeholder="Search admin, action or notes"
                  label="entries"
                  selects={[
                    { key: "entity", label: "Entities", format: humanize },
                    { key: "action", label: "Actions", format: humanize },
                  ]}
                />
                <NoMatches filter={logFilter} />
                {logs.length === 0 ? (
                  <EmptyState
                    bare
                    icon={ScrollText}
                    iconSize={24}
                    title="No audit entries yet"
                  >
                    Verification, feature, archive and flag actions are recorded
                    here.
                  </EmptyState>
                ) : (
                  <>
                    <div
                      className="table-responsive scroll-box"
                      style={{ "--scroll-h": "520px" }}
                    >
                      <table className="data-table">
                        <thead>
                          <tr>
                            <th>When</th>
                            <th>Entity</th>
                            <th>Action</th>
                            <th>By</th>
                            <th>Notes</th>
                          </tr>
                        </thead>
                        <tbody>
                          {logPage.slice.map((log) => (
                            <tr key={log.id}>
                              <td style={{ whiteSpace: "nowrap" }}>
                                {formatDateTime(log.created_at)}
                              </td>
                              <td>
                                <span className="badge badge-role">
                                  {log.entity_type}
                                </span>
                              </td>
                              <td>
                                {log.action}
                                {log.metadata?.status
                                  ? ` → ${log.metadata.status}`
                                  : ""}
                              </td>
                              <td>{log.performed_by_email || "—"}</td>
                              <td>{log.reason || log.notes || "—"}</td>
                            </tr>
                          ))}
                        </tbody>
                      </table>
                    </div>
                    <Pager {...logPage} label="entries" />
                  </>
                )}
              </QueryState>
            </div>
          </div>
        </div>
        <div className="dash-cell">
          <div>
            <SectionHead title="Broadcast notification" />
            <div className="card">
              <form onSubmit={handleBroadcast}>
                <div className="form-group">
                  <label className="form-label" htmlFor="bc-target">
                    Target audience
                  </label>
                  <select
                    id="bc-target"
                    className="input-select"
                    style={{ width: "100%" }}
                    value={target}
                    onChange={(e) => setTarget(e.target.value)}
                  >
                    <option value="TEACHER">All registered teachers</option>
                    <option value="INSTITUTE">All partner institutes</option>
                    <option value="ALL">
                      Everyone (Teachers & Institutes)
                    </option>
                  </select>
                </div>

                <div className="form-group">
                  <label className="form-label" htmlFor="bc-title">
                    Title (optional)
                  </label>
                  <input
                    id="bc-title"
                    type="text"
                    className="input-field"
                    placeholder="Announcement from FacultyKart"
                    value={title}
                    onChange={(e) => setTitle(e.target.value)}
                  />
                </div>

                <div className="form-group">
                  <label className="form-label" htmlFor="bc-message">
                    Message
                  </label>
                  <textarea
                    id="bc-message"
                    className="input-field"
                    rows={4}
                    placeholder="Message"
                    value={message}
                    onChange={(e) => setMessage(e.target.value)}
                    required
                  />
                </div>

                <button
                  type="submit"
                  className="btn btn-primary"
                  disabled={broadcast.isPending}
                  style={{ width: "100%" }}
                >
                  <Send size={16} />{" "}
                  {broadcast.isPending ? "Sending…" : "Send broadcast"}
                </button>
              </form>
            </div>
          </div>
          <ActiveSessions />
        </div>
      </div>
      {openInquiry &&
        (() => {
          const q = openInquiry;
          const { topic, body } = splitInquiry(q.message);
          return (
            <Modal
              title="Contact inquiry"
              onClose={() => setOpenInquiryId(null)}
              maxWidth="560px"
            >
              <div
                style={{ display: "flex", flexDirection: "column", gap: 16 }}
              >
                <div style={{ display: "flex", gap: 12, alignItems: "center" }}>
                  <span
                    className="inquiry-avatar"
                    style={{ width: 40, height: 40, fontSize: 13 }}
                    aria-hidden="true"
                  >
                    {initialsOf(q.name, "?")}
                  </span>
                  <span
                    style={{
                      display: "flex",
                      flexDirection: "column",
                      gap: 2,
                      minWidth: 0,
                      flex: 1,
                    }}
                  >
                    <strong style={{ fontSize: 15, fontWeight: 600 }}>
                      {q.name}
                    </strong>
                    <a
                      href={`mailto:${q.email}`}
                      className="link-brand"
                      style={{ fontSize: 13.5, wordBreak: "break-all" }}
                    >
                      {q.email}
                    </a>
                  </span>
                  <span
                    className="status-dot"
                    data-tone={INQUIRY_TONE[q.status]}
                  >
                    {INQUIRY_LABEL[q.status] || q.status}
                  </span>
                </div>

                <dl
                  className="kv-list"
                  style={{
                    border: "1px solid var(--border-color)",
                    borderRadius: 12,
                    padding: "0 14px",
                    background: "#FAFAFA",
                  }}
                >
                  {q.role && (
                    <div>
                      <dt>Role</dt>
                      <dd>{q.role}</dd>
                    </div>
                  )}
                  {topic && (
                    <div>
                      <dt>Topic</dt>
                      <dd>{topic}</dd>
                    </div>
                  )}
                  <div>
                    <dt>Received</dt>
                    <dd>{formatDateTime(q.created_at)}</dd>
                  </div>
                </dl>

                <div
                  style={{ display: "flex", flexDirection: "column", gap: 6 }}
                >
                  <span className="form-label">Message</span>
                  <div className="inquiry-message">{body || "—"}</div>
                </div>

                <div
                  style={{
                    display: "flex",
                    justifyContent: "space-between",
                    alignItems: "center",
                    gap: 12,
                    flexWrap: "wrap",
                    paddingTop: 4,
                  }}
                >
                  <div className="segmented" role="tablist" aria-label="Status">
                    {Object.entries(INQUIRY_LABEL).map(([value, label]) => (
                      <button
                        key={value}
                        type="button"
                        role="tab"
                        aria-selected={q.status === value}
                        disabled={updateInquiry.isPending}
                        onClick={() =>
                          q.status !== value &&
                          updateInquiry.mutate(
                            { id: q.id, status: value },
                            {
                              onSuccess: () =>
                                notify.success(
                                  `Marked as ${label.toLowerCase()}`,
                                ),
                              onError: (error) =>
                                notify.apiError(
                                  error,
                                  "Could not update the inquiry",
                                ),
                            },
                          )
                        }
                      >
                        {label}
                      </button>
                    ))}
                  </div>
                  <a
                    href={`mailto:${q.email}?subject=${encodeURIComponent(`Re: ${topic || "Your message to FacultyKart"}`)}`}
                    className="btn btn-primary btn-sm"
                  >
                    <Reply size={14} aria-hidden="true" /> Reply by email
                  </a>
                </div>
              </div>
            </Modal>
          );
        })()}
    </div>
  );
}
