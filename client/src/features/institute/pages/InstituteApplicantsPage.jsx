import { useState } from "react";
import { useSearchParams } from "react-router";
import {
  useReceivedApplications,
  useScheduleInterview,
  useUpdateApplicationStatus,
} from "../hooks/useInstitute";
import ApplicantDetailsModal from "../components/ApplicantDetailsModal";
import { DashboardHeader } from "@/shared/components/layout/DashboardLayout";
import QueryState from "@/shared/components/QueryState";
import Modal from "@/shared/components/Modal";
import { useDocumentTitle } from "@/shared/hooks/useDocumentTitle";
import { notify } from "@/shared/utils/notify";
import { useConfirm } from "@/shared/components/ConfirmDialog";
import { formatDate } from "@/shared/utils/format";
import { initialsOf } from "@/shared/utils/subject";
import {
  APPLICATION_STATUS_OPTIONS,
  canTransitionApplicationStatus,
} from "@/shared/constants/options";
import { Search } from "lucide-react";

const today = () => new Date().toISOString().split("T")[0];

function ScheduleDemoModal({ application, onClose }) {
  const schedule = useScheduleInterview();
  const [form, setForm] = useState({
    date: today(),
    time: "11:00",
    topic: "",
    meetingLink: "",
    notes: "",
  });
  const set = (field) => (e) => setForm({ ...form, [field]: e.target.value });

  const handleSubmit = (e) => {
    e.preventDefault();
    if (!form.topic.trim())
      return notify.error("Please enter the demo lecture topic");
    // Send the local date/time as an ISO instant so the teacher sees the same moment in their timezone.
    const scheduledAt = new Date(
      `${form.date}T${form.time || "00:00"}`,
    ).toISOString();
    schedule.mutate(
      { applicationId: application.id, ...form, scheduledAt },
      {
        onSuccess: () => {
          notify.success("Demo lecture scheduled");
          onClose();
        },
        onError: (error) => notify.apiError(error, "Scheduling failed"),
      },
    );
  };

  return (
    <Modal title="Schedule demo lecture" onClose={onClose}>
      <form onSubmit={handleSubmit}>
        <div className="form-group">
          <label className="form-label" htmlFor="sd-name">
            Candidate name
          </label>
          <input
            id="sd-name"
            type="text"
            className="input-field"
            value={`${application.teacher_name} — ${application.vacancy_title}`}
            disabled
          />
        </div>

        <div className="grid grid-cols-1 gap-x-4 sm:grid-cols-2">
          <div className="form-group">
            <label className="form-label" htmlFor="sd-date">
              Demo date
            </label>
            <input
              id="sd-date"
              type="date"
              className="input-field"
              min={today()}
              value={form.date}
              onChange={set("date")}
              required
            />
          </div>
          <div className="form-group">
            <label className="form-label" htmlFor="sd-time">
              Time
            </label>
            <input
              id="sd-time"
              type="time"
              className="input-field"
              value={form.time}
              onChange={set("time")}
              required
            />
          </div>
        </div>

        <div className="form-group">
          <label className="form-label" htmlFor="sd-topic">
            Demo lecture topic
          </label>
          <input
            id="sd-topic"
            type="text"
            className="input-field"
            placeholder="e.g. Rotational Dynamics with Advanced Level Problems"
            value={form.topic}
            onChange={set("topic")}
            required
          />
        </div>

        <div className="form-group">
          <label className="form-label" htmlFor="sd-link">
            Video meeting URL
          </label>
          <input
            id="sd-link"
            type="url"
            className="input-field"
            placeholder="https://meet.google.com/..."
            value={form.meetingLink}
            onChange={set("meetingLink")}
          />
        </div>

        <div className="form-group">
          <label className="form-label" htmlFor="sd-notes">
            Instructions for the candidate
          </label>
          <textarea
            id="sd-notes"
            className="input-field"
            rows={3}
            placeholder="Duration, format, what to prepare"
            value={form.notes}
            onChange={set("notes")}
          />
        </div>

        <button
          type="submit"
          className="btn btn-primary"
          style={{ width: "100%", marginTop: 8 }}
          disabled={schedule.isPending}
        >
          {schedule.isPending ? "Scheduling…" : "Confirm demo schedule"}
        </button>
      </form>
    </Modal>
  );
}

const COLUMNS = [
  { status: "APPLIED", name: "New", dot: "#A1A1AA" },
  { status: "UNDER_REVIEW", name: "In review", dot: "#3B82F6" },
  { status: "SHORTLISTED", name: "Shortlisted", dot: "#8B5CF6" },
  { status: "INTERVIEW", name: "Demo round", dot: "#F59E0B" },
  { status: "SELECTED", name: "Offer", dot: "#10B981" },
];

/** Five-column applicant board. `onAdvance(app)` moves a card to the next stage. */
export function PipelineBoard({
  applications,
  readOnly = false,
  onOpen,
  onAdvance,
  busyId,
}) {
  return (
    <div className={`kanban${readOnly ? " is-compact" : ""}`}>
      {COLUMNS.map((col, ci) => {
        const cards = applications.filter(
          (a) => (a.status || "APPLIED") === col.status,
        );
        const next = COLUMNS[ci + 1];
        return (
          <div key={col.status} className="kanban-col">
            <span
              className="kanban-col-head"
              style={{ padding: "2px 2px 4px" }}
            >
              <span className="sq" style={{ background: col.dot }} />
              {col.name}
              <span className="n">{cards.length}</span>
            </span>
            <div className="kanban-cards">
              {cards.length === 0 && <div className="kanban-empty">Empty</div>}
              {cards.map((a) => (
                <div key={a.id} className="kanban-card">
                  <button
                    type="button"
                    onClick={() => onOpen?.(a)}
                    disabled={!onOpen}
                    style={{
                      display: "flex",
                      gap: 8,
                      alignItems: "center",
                      background: "none",
                      border: 0,
                      padding: 0,
                      textAlign: "left",
                      cursor: onOpen ? "pointer" : "default",
                      minWidth: 0,
                    }}
                  >
                    <span
                      className="avatar-xs"
                      style={{ width: 28, height: 28, fontSize: 11 }}
                    >
                      {initialsOf(a.teacher_name)}
                    </span>
                    <span
                      style={{
                        display: "flex",
                        flexDirection: "column",
                        minWidth: 0,
                      }}
                    >
                      <span
                        style={{
                          fontSize: 13,
                          fontWeight: 500,
                          whiteSpace: "nowrap",
                          overflow: "hidden",
                          textOverflow: "ellipsis",
                        }}
                      >
                        {a.teacher_name}
                      </span>
                      <span
                        style={{
                          fontSize: 11.5,
                          color: "var(--text-muted)",
                          whiteSpace: "nowrap",
                          overflow: "hidden",
                          textOverflow: "ellipsis",
                        }}
                      >
                        {a.vacancy_title}
                      </span>
                    </span>
                  </button>
                  {a.interview_date && col.status === "INTERVIEW" && (
                    <span
                      className="mono"
                      style={{ fontSize: 11, color: "var(--text-muted)" }}
                    >
                      {formatDate(a.interview_date)}
                      {a.interview_time ? ` · ${a.interview_time}` : ""}
                    </span>
                  )}
                  {!readOnly && next && (
                    <button
                      type="button"
                      className="btn btn-outline btn-sm"
                      style={{
                        minHeight: 28,
                        height: 28,
                        fontSize: 12,
                        justifyContent: "flex-start",
                      }}
                      disabled={busyId === a.id}
                      onClick={() => onAdvance?.(a, next.status)}
                    >
                      → {next.name}
                    </button>
                  )}
                </div>
              ))}
            </div>
          </div>
        );
      })}
    </div>
  );
}

export default function InstituteApplicantsPage() {
  useDocumentTitle("Applicants");
  const query = useReceivedApplications();
  const updateStatus = useUpdateApplicationStatus();
  const confirm = useConfirm();
  const [params, setParams] = useSearchParams();
  const vacancyId = params.get("vacancy") || "";
  const [demoFor, setDemoFor] = useState(null);
  const [selectedApplicantId, setSelectedApplicantId] = useState(null);
  const all = query.data || [];
  const vacancyOptions = [
    ...new Map(all.map((a) => [a.vacancy_id, a.vacancy_title])).entries(),
  ];
  const [nameQuery, setNameQuery] = useState("");
  const needle = nameQuery.trim().toLowerCase();
  const applicants = all.filter(
    (a) =>
      (!vacancyId || a.vacancy_id === vacancyId) &&
      (!needle ||
        `${a.teacher_name} ${a.vacancy_title}`.toLowerCase().includes(needle)),
  );
  const closed = applicants.filter((a) =>
    ["REJECTED", "WITHDRAWN"].includes(a.status),
  );
  const selectedApplicant = selectedApplicantId
    ? all.find((a) => a.id === selectedApplicantId) || null
    : null;

  const statusLabelOf = (value) =>
    APPLICATION_STATUS_OPTIONS.find((o) => o.value === value)?.label ||
    (value === "WITHDRAWN" ? "Withdrawn" : value);

  const handleStatusChange = async (app, status) => {
    const currentStatus = app.status || "APPLIED";
    if (status === currentStatus) return;
    if (!canTransitionApplicationStatus(currentStatus, status)) {
      notify.error(
        "Status can only move forward and cannot be changed once finalized",
      );
      return;
    }

    if (status === "REJECTED") {
      const ok = await confirm({
        title: `Reject ${app.teacher_name}?`,
        message: `They will be notified by email and in-app that their application for "${app.vacancy_title}" was not taken forward. This decision is final and cannot be reversed.`,
        confirmLabel: "Reject applicant",
        tone: "danger",
      });
      if (!ok) return;
    } else if (status === "SELECTED") {
      const ok = await confirm({
        title: `Select ${app.teacher_name}?`,
        message: `Mark ${app.teacher_name} as Selected for "${app.vacancy_title}"? This decision is final and cannot be reversed.`,
        confirmLabel: "Confirm selection",
      });
      if (!ok) return;
    }

    updateStatus.mutate(
      { id: app.id, status },
      {
        onSuccess: () => notify.success(`Moved to ${statusLabelOf(status)}`),
        onError: (error) => notify.apiError(error, "Failed to update status"),
      },
    );
  };

  // Moving into the demo round means scheduling it, so that step opens the scheduler.
  const advance = (app, status) =>
    status === "INTERVIEW" && !app.interview_date
      ? setDemoFor(app)
      : handleStatusChange(app, status);

  return (
    <div>
      <DashboardHeader
        title="Applicant pipeline"
        subtitle="Move candidates from new to offer. Open a card for the profile, resume and demo scheduling."
        actions={
          vacancyOptions.length > 1 && (
            <select
              className="input-select"
              style={{ width: "auto", minWidth: 220 }}
              aria-label="Vacancy"
              value={vacancyId}
              onChange={(e) =>
                setParams(e.target.value ? { vacancy: e.target.value } : {}, {
                  replace: true,
                })
              }
            >
              <option value="">All vacancies</option>
              {vacancyOptions.map(([id, title]) => (
                <option key={id} value={id}>
                  {title}
                </option>
              ))}
            </select>
          )
        }
      />

      {all.length > 0 && (
        <div className="list-toolbar">
          <label className="list-toolbar-search">
            <Search size={15} aria-hidden="true" />
            <input
              type="search"
              value={nameQuery}
              onChange={(e) => setNameQuery(e.target.value)}
              placeholder="Search applicant or vacancy"
              aria-label="Search applicants"
            />
          </label>
          <span className="list-toolbar-meta">
            <span className="mono">
              {applicants.length === all.length
                ? all.length
                : `${applicants.length} of ${all.length}`}
            </span>{" "}
            applicants
          </span>
        </div>
      )}
      <QueryState query={query} loadingLabel="Loading applicants" skeleton="kanban">
        {applicants.length === 0 ? (
          <div className="empty-state-card">
            <h3>No applications received yet</h3>
            <p>
              When verified teachers apply to your vacancies, they appear here
              as cards you can move through the pipeline.
            </p>
          </div>
        ) : (
          <>
            <PipelineBoard
              applications={applicants}
              onOpen={(a) => setSelectedApplicantId(a.id)}
              onAdvance={advance}
              busyId={
                updateStatus.isPending ? updateStatus.variables?.id : null
              }
            />
            {closed.length > 0 && (
              <div style={{ marginTop: 24 }}>
                <div
                  style={{
                    fontSize: 15,
                    fontWeight: 600,
                    margin: "0 2px 10px",
                  }}
                >
                  Closed{" "}
                  <span
                    className="mono"
                    style={{
                      fontSize: 12,
                      color: "var(--text-faint)",
                      fontWeight: 400,
                    }}
                  >
                    {closed.length}
                  </span>
                </div>
                <div
                  className="list-box scroll-box"
                  style={{ "--scroll-h": "320px" }}
                >
                  {closed.map((a) => (
                    <button
                      key={a.id}
                      type="button"
                      className="list-box-row"
                      onClick={() => setSelectedApplicantId(a.id)}
                      style={{
                        width: "100%",
                        gridTemplateColumns: "minmax(0,1fr) auto",
                        border: 0,
                        borderBottom: "1px solid #F4F4F5",
                        background: "#fff",
                        textAlign: "left",
                        cursor: "pointer",
                        fontFamily: "inherit",
                      }}
                    >
                      <span style={{ fontSize: 14 }}>
                        {a.teacher_name}{" "}
                        <span
                          style={{ color: "var(--text-muted)", fontSize: 12.5 }}
                        >
                          · {a.vacancy_title}
                        </span>
                      </span>
                      <span
                        className="status-dot"
                        data-tone={a.status === "REJECTED" ? "red" : undefined}
                      >
                        {statusLabelOf(a.status)}
                      </span>
                    </button>
                  ))}
                </div>
              </div>
            )}
          </>
        )}
      </QueryState>

      {selectedApplicant && (
        <ApplicantDetailsModal
          application={selectedApplicant}
          onClose={() => setSelectedApplicantId(null)}
          onUpdateStatus={handleStatusChange}
          onScheduleDemo={(app) => setDemoFor(app)}
          isUpdating={updateStatus.isPending}
        />
      )}

      {demoFor && (
        <ScheduleDemoModal
          application={demoFor}
          onClose={() => setDemoFor(null)}
        />
      )}
    </div>
  );
}
