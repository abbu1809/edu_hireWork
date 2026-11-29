import { useAdminPayments } from "../hooks/useAdmin";
import {
  DashboardHeader,
  KpiCard,
} from "@/shared/components/layout/DashboardLayout";
import { RailCard, SectionHead } from "@/shared/components/ui/Rail";
import QueryState from "@/shared/components/QueryState";
import { useDocumentTitle } from "@/shared/hooks/useDocumentTitle";
import { formatCurrency, formatDateTime } from "@/shared/utils/format";
import { usePaged } from "@/shared/hooks/useListWindow";
import Pager from "@/shared/components/ui/Pager";
import { useListFilter } from "@/shared/hooks/useListFilter";
import ListToolbar, { NoMatches, humanize } from "@/shared/components/ui/ListToolbar";

const STATUS_BADGE = {
  CAPTURED: "badge-verified",
  CREATED: "badge-pending",
  FAILED: "badge-rejected",
  REFUNDED: "badge-gold",
};

export default function AdminFinancePage() {
  useDocumentTitle("Finance");
  const query = useAdminPayments();
  const payments = query.data || [];
  const payFilter = useListFilter(payments, { search: (p) => [p.payer_name, p.payment_id, p.order_id].join(" "), fields: { status: (p) => p.status, purpose: (p) => p.purpose, method: (p) => p.method } });
  const paymentPage = usePaged(payFilter.filtered, 20, payFilter.key);
  const captured = payments.filter((p) => p.status === "CAPTURED");
  const revenue = captured.reduce((sum, p) => sum + Number(p.amount || 0), 0);
  const byPurpose = Object.entries(
    captured.reduce((acc, p) => {
      const key = p.purpose || "Other";
      acc[key] = (acc[key] || 0) + Number(p.amount || 0);
      return acc;
    }, {}),
  ).sort((a, b) => b[1] - a[1]);

  return (
    <div>
      <DashboardHeader
        title="Finance"
        subtitle="Razorpay payments for contact unlocks and teacher activation"
      />

      <div className="dash-rows">
        <div className="span-all">
          <div className="kpi-grid" style={{ marginBottom: 0 }}>
            <KpiCard label="Total volume" value={formatCurrency(revenue)} />
            <KpiCard label="Captured payments" value={captured.length} />
            <KpiCard
              label="Pending orders"
              value={payments.filter((p) => p.status === "CREATED").length}
            />
            <KpiCard
              label="Failed"
              value={payments.filter((p) => p.status === "FAILED").length}
            />
          </div>
        </div>

        <div className="dash-cell">
          <div>
            <SectionHead
              title={`Transactions${payments.length ? ` · ${payments.length}` : ""}`}
            />
            <QueryState query={query} loadingLabel="Loading transactions">
              <ListToolbar filter={payFilter} placeholder="Search payer or payment ID" label="transactions" selects={[{ key: "status", label: "Statuses", format: humanize }, { key: "purpose", label: "Purposes" }, { key: "method", label: "Methods", format: humanize }]} />
              <NoMatches filter={payFilter} />
              {payments.length === 0 ? (
                <div className="empty-state-card">
                  <h3>No transactions yet</h3>
                  <p>
                    Razorpay payments for contact unlocks and teacher activation
                    appear here.
                  </p>
                </div>
              ) : (
                <>
                  <div className="table-responsive">
                    <table className="data-table">
                      <thead>
                        <tr>
                          <th>Date</th>
                          <th>Payer</th>
                          <th>Purpose</th>
                          <th>Amount</th>
                          <th>Method</th>
                          <th>Status</th>
                          <th>Payment ID</th>
                        </tr>
                      </thead>
                      <tbody>
                        {paymentPage.slice.map((p) => (
                          <tr key={p.id}>
                            <td style={{ whiteSpace: "nowrap" }}>
                              {formatDateTime(p.created_at)}
                            </td>
                            <td>
                              <strong style={{ fontWeight: 500 }}>
                                {p.payer_name}
                              </strong>
                            </td>
                            <td>{p.purpose}</td>
                            <td
                              className="mono"
                              style={{ whiteSpace: "nowrap" }}
                            >
                              {formatCurrency(p.amount)}
                            </td>
                            <td>{p.method || "—"}</td>
                            <td>
                              <span
                                className={`badge ${STATUS_BADGE[p.status] || "badge-role"}`}
                              >
                                {p.status}
                              </span>
                            </td>
                            <td className="mono" style={{ fontSize: 12 }}>
                              {p.payment_id || p.order_id}
                            </td>
                          </tr>
                        ))}
                      </tbody>
                    </table>
                  </div>
                  <Pager {...paymentPage} label="transactions" />
                </>
              )}
            </QueryState>
          </div>
        </div>
        <div className="dash-cell">
          <RailCard title="Revenue by purpose">
            {byPurpose.length === 0 ? (
              <span style={{ fontSize: 13.5, color: "var(--text-muted)" }}>
                No captured payments yet.
              </span>
            ) : (
              <div
                style={{ display: "flex", flexDirection: "column", gap: 10 }}
              >
                {byPurpose.map(([purpose, amount]) => (
                  <div
                    key={purpose}
                    style={{ display: "flex", flexDirection: "column", gap: 5 }}
                  >
                    <span
                      style={{
                        display: "flex",
                        justifyContent: "space-between",
                        gap: 8,
                        fontSize: 13,
                      }}
                    >
                      <span style={{ color: "var(--text-secondary)" }}>
                        {purpose}
                      </span>
                      <span className="mono" style={{ fontSize: 12 }}>
                        {formatCurrency(amount)}
                      </span>
                    </span>
                    <span
                      style={{
                        height: 4,
                        borderRadius: 2,
                        background: "#F4F4F5",
                        overflow: "hidden",
                      }}
                    >
                      <span
                        style={{
                          display: "block",
                          height: 4,
                          width: `${revenue ? (amount / revenue) * 100 : 0}%`,
                          background: "var(--color-brand-green)",
                          borderRadius: 2,
                        }}
                      />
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
