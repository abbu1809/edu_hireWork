import { Link } from "react-router";
import {
  useAdminPayments,
  useAdminStats,
  useAdminTeachers,
} from "../hooks/useAdmin";
import { useEntityActions } from "../hooks/useEntityActions";
import { usePlatformSettings } from "@/features/site/hooks/useSite";
import {
  DashboardHeader,
  KpiCard,
} from "@/shared/components/layout/DashboardLayout";
import { RailCard, SectionHead } from "@/shared/components/ui/Rail";
import QueryState from "@/shared/components/QueryState";
import { useDocumentTitle } from "@/shared/hooks/useDocumentTitle";
import {
  formatCurrency,
  formatDateTime,
  isVerifiedProfile,
} from "@/shared/utils/format";

export default function AdminOverviewPage() {
  useDocumentTitle("Admin overview");
  const { data: stats } = useAdminStats();
  const teachersQuery = useAdminTeachers();
  const { data: payments = [] } = useAdminPayments();
  const { data: settings } = usePlatformSettings();
  const actions = useEntityActions("teachers");

  const pending = (teachersQuery.data || []).filter(
    (t) =>
      !isVerifiedProfile(t) &&
      t.verification_status !== "Rejected" &&
      t.profile_status !== "Archived",
  );
  const maintenance =
    settings?.maintenance_mode === true ||
    settings?.maintenance_mode === "true";
  const recentPayments = [...payments]
    .sort((a, b) => new Date(b.created_at) - new Date(a.created_at))
    .slice(0, 5);

  return (
    <div>
      <DashboardHeader
        title="Overview"
        subtitle="Accounts, vacancies, revenue and pending verifications"
      />

      <div className="dash-rows">
        <div className="span-all">
          <div className="kpi-grid" style={{ marginBottom: 0 }}>
            <KpiCard label="Teachers" value={stats?.totalTeachers ?? "—"} />
            <KpiCard label="Institutes" value={stats?.totalInstitutes ?? "—"} />
            <KpiCard label="Vacancies" value={stats?.totalVacancies ?? "—"} />
            <KpiCard
              label="Gross revenue"
              value={stats ? formatCurrency(stats.totalRevenue) : "—"}
            />
          </div>
        </div>

        {/* Row: pending KYC | platform status + recent payments */}
        <div className="dash-cell">
          <div>
            <SectionHead
              title={`Pending KYC approvals${pending.length ? ` · ${pending.length}` : ""}`}
              to="/admin/teachers"
              label="All teachers"
            />
            <QueryState query={teachersQuery} loadingLabel="Loading teachers">
              {pending.length === 0 ? (
                <div className="empty-state-card">
                  <h3>All KYC submissions cleared</h3>
                  <p>
                    No teacher verification requests are waiting for review.
                  </p>
                </div>
              ) : (
                <div
                  className="table-responsive scroll-box"
                  style={{ "--scroll-h": "520px" }}
                >
                  <table className="data-table">
                    <thead>
                      <tr>
                        <th>Teacher</th>
                        <th>Subject</th>
                        <th>Qualification</th>
                        <th>City</th>
                        <th>Actions</th>
                      </tr>
                    </thead>
                    <tbody>
                      {pending.map((t) => (
                        <tr key={t.id}>
                          <td>
                            <strong style={{ fontWeight: 500 }}>
                              {t.name}
                            </strong>
                          </td>
                          <td>
                            {t.primary_subject && (
                              <span className="badge badge-role">
                                {t.primary_subject}
                              </span>
                            )}
                          </td>
                          <td>{t.qualification || "—"}</td>
                          <td>{t.city || "—"}</td>
                          <td>
                            <div style={{ display: "flex", gap: 6 }}>
                              <button
                                className="btn btn-primary btn-sm"
                                disabled={actions.pending}
                                onClick={() =>
                                  actions.setVerification(t, "Verified")
                                }
                              >
                                Approve
                              </button>
                              <button
                                className="btn btn-danger-outline btn-sm"
                                disabled={actions.pending}
                                onClick={() =>
                                  actions.setVerification(t, "Rejected")
                                }
                              >
                                Reject
                              </button>
                            </div>
                          </td>
                        </tr>
                      ))}
                    </tbody>
                  </table>
                </div>
              )}
            </QueryState>
          </div>
        </div>
        <div className="dash-cell">
          <RailCard
            title="Platform status"
            to="/admin/governance"
            linkLabel="Governance"
          >
            <dl className="kv-list">
              <div>
                <dt>Site</dt>
                <dd>
                  <span
                    className="status-dot"
                    data-tone={maintenance ? "red" : "green"}
                  >
                    {maintenance ? "Maintenance on" : "Live"}
                  </span>
                </dd>
              </div>
              <div>
                <dt>Pending KYC</dt>
                <dd className="mono" style={{ fontSize: 13 }}>
                  {pending.length}
                </dd>
              </div>
              <div>
                <dt>Content articles</dt>
                <dd className="mono" style={{ fontSize: 13 }}>
                  {stats?.totalArticles ?? "—"}
                </dd>
              </div>
            </dl>
          </RailCard>
          <RailCard
            title="Recent payments"
            to={payments.length ? "/admin/finance" : undefined}
          >
            {recentPayments.length === 0 ? (
              <span style={{ fontSize: 13.5, color: "var(--text-muted)" }}>
                No payments yet.
              </span>
            ) : (
              <div style={{ display: "flex", flexDirection: "column" }}>
                {recentPayments.map((p, i) => (
                  <div
                    key={p.id}
                    style={{
                      display: "flex",
                      justifyContent: "space-between",
                      gap: 10,
                      alignItems: "center",
                      padding: "10px 0",
                      borderTop: i ? "1px solid #F4F4F5" : 0,
                    }}
                  >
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
                          fontSize: 14,
                          fontWeight: 500,
                          whiteSpace: "nowrap",
                          overflow: "hidden",
                          textOverflow: "ellipsis",
                        }}
                      >
                        {p.payer_name || "—"}
                      </span>
                      <span
                        style={{ fontSize: 12, color: "var(--text-muted)" }}
                      >
                        {formatDateTime(p.created_at)}
                      </span>
                    </span>
                    <span
                      className="mono"
                      style={{
                        fontSize: 13,
                        color:
                          p.status === "CAPTURED"
                            ? "var(--text-primary)"
                            : "var(--text-faint)",
                      }}
                    >
                      {formatCurrency(p.amount)}
                    </span>
                  </div>
                ))}
              </div>
            )}
          </RailCard>
        </div>
      </div>
    </div>
  );
}
