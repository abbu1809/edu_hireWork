import { Link } from "react-router";
import { useDispatch } from "react-redux";
import { useAuth } from "@/features/auth/hooks/useAuth";
import { useApplyToVacancy, useMyApplications } from "@/features/teacher/hooks/useTeacher";
import { openFacultyCheckout } from "@/features/payments/store/paymentSlice";
import { notify } from "@/shared/utils/notify";
import { useThrottledCallback } from "@/shared/hooks/useThrottledCallback";
import { CheckCircle2, ShieldAlert } from "lucide-react";

/**
 * Apply action that adapts to who is looking: guests are sent to sign-up,
 * teachers apply in place, institutes and admins see a note.
 * Requires at least 75% profile completion for teachers.
 */
export default function ApplyButton({ vacancy, label = "Apply now", onApplied, className = "" }) {
  const dispatch = useDispatch();
  const { currentUser, role } = useAuth();
  const isTeacher = role === "teacher";
  const { data: applications = [] } = useMyApplications({ enabled: isTeacher });
  const apply = useApplyToVacancy();

  const completionPercent = currentUser?.profile_completion_percent ?? 0;
  const isUnderThreshold = isTeacher && completionPercent < 75;
  const isPlatformFeePaid = Boolean(currentUser?.is_platform_fee_paid);

  const handleApply = useThrottledCallback(() => {
    if (isUnderThreshold) {
      const missing = (currentUser?.missing_profile_items || []).join(", ");
      notify.error(
        `Profile is only ${completionPercent}% complete. Complete at least 75% of your profile before applying. Missing: ${missing || "required details"}.`
      );
      return;
    }
    if (isTeacher && !isPlatformFeePaid) {
      notify.info("Pay the one-time ₹9 activation fee to apply");
      dispatch(openFacultyCheckout());
      return;
    }
    apply.mutate(vacancy.id, {
      onSuccess: () => {
        notify.success(`Application sent for ${vacancy.title}`);
        onApplied?.();
      },
      onError: (error) =>
        error?.response?.status === 409 ? notify.warning("You have already applied for this vacancy") : notify.apiError(error, "Application failed"),
    });
  });

  if (!currentUser) {
    return (
      <Link to="/auth?mode=signup&role=teacher" className={`btn btn-primary ${className}`} style={{ width: "100%" }}>
        {label}
      </Link>
    );
  }

  if (!isTeacher) {
    return (
      <button className={`btn btn-outline ${className}`} style={{ width: "100%" }} disabled>
        Teacher accounts can apply
      </button>
    );
  }

  // One application per teacher per vacancy (DB constraint) — a withdrawn one still counts.
  const existing = applications.find((a) => a.vacancy_id === vacancy.id);
  const alreadyApplied = Boolean(existing);
  const withdrawn = existing?.status === "WITHDRAWN";

  if (isUnderThreshold && !alreadyApplied) {
    return (
      <Link
        to="/teacher/profile"
        className={`btn btn-outline ${className}`}
        style={{ width: "100%" }}
        title={`Profile ${completionPercent}% complete. Complete missing sections to reach 75% before applying.`}
      >
        <ShieldAlert size={15} /> Complete profile to apply ({completionPercent}%)
      </Link>
    );
  }

  if (!isUnderThreshold && !alreadyApplied && !isPlatformFeePaid) {
    return (
      <button
        type="button"
        className={`btn btn-primary ${className}`}
        style={{ width: "100%" }}
        onClick={() => dispatch(openFacultyCheckout())}
        title="Pay one-time ₹9 platform activation fee to apply"
      >
        Pay ₹9 to activate and apply
      </button>
    );
  }

  return (
    <button
      className={`btn ${alreadyApplied ? "btn-outline" : "btn-primary"} ${className}`}
      style={{ width: "100%" }}
      disabled={alreadyApplied || apply.isPending}
      onClick={handleApply}
    >
      {withdrawn ? "Application withdrawn" : alreadyApplied ? <><CheckCircle2 size={16} aria-hidden="true" /> Already applied</> : apply.isPending ? "Submitting…" : label}
    </button>
  );
}
