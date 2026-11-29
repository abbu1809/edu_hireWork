import { Link } from "react-router";
import { useDispatch } from "react-redux";
import { useAuth } from "@/features/auth/hooks/useAuth";
import { openFacultyCheckout } from "@/features/payments/store/paymentSlice";

/** Profile-completion banner (v3): progress, what's missing and the one next action. */
export default function ProfileCompletionCard({
  role = "teacher",
  percent = 0,
  missingItems = [],
  actionUrl = role === "teacher" ? "/teacher/profile" : "/institute/profile",
  style,
}) {
  const dispatch = useDispatch();
  const { currentUser } = useAuth();
  const eligible = percent >= 75;
  const feePaid = Boolean(currentUser?.is_platform_fee_paid);
  const needsFee = role === "teacher" && eligible && !feePaid;

  if (percent >= 100 && !needsFee) return null;

  const hint = needsFee
    ? "Pay the one-time ₹9 activation fee to start applying"
    : missingItems.length
      ? `${eligible ? "Add" : "Missing"}: ${missingItems.slice(0, 3).join(", ")}${missingItems.length > 3 ? ` +${missingItems.length - 3} more` : ""}`
      : eligible
        ? "Complete the rest to appear higher in searches"
        : `Reach 75% to ${role === "teacher" ? "apply for vacancies" : "post vacancies"}`;

  return (
    <div
      style={{
        border: "1px solid var(--border-color)",
        borderRadius: 14,
        padding: 16,
        display: "flex",
        flexWrap: "wrap",
        gap: "14px 24px",
        alignItems: "center",
        background: "linear-gradient(90deg,#F0FDF4,#FFFFFF 60%)",
        marginBottom: 20,
        ...style,
      }}
    >
      <div style={{ flex: "1 1 260px", display: "flex", flexDirection: "column", gap: 8 }}>
        <div style={{ display: "flex", justifyContent: "space-between", fontSize: 13.5 }}>
          <span style={{ fontWeight: 500 }}>Profile {percent}% complete</span>
          {!eligible && <span className="mono" style={{ fontSize: 12, color: "var(--text-muted)" }}>75% to {role === "teacher" ? "apply" : "post"}</span>}
        </div>
        <div className="progress" role="progressbar" aria-valuenow={percent} aria-valuemin={0} aria-valuemax={100} aria-label="Profile completion">
          <span style={{ width: `${percent}%` }} />
        </div>
        <span style={{ fontSize: 12.5, color: "var(--text-muted)" }}>{hint}</span>
      </div>
      {needsFee ? (
        <button type="button" className="btn btn-black btn-sm" onClick={() => dispatch(openFacultyCheckout())}>
          Pay ₹9 & activate
        </button>
      ) : (
        <Link to={actionUrl} className="btn btn-black btn-sm">
          {eligible ? "Improve profile" : "Complete profile"}
        </Link>
      )}
    </div>
  );
}
