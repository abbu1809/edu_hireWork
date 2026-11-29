import { useState } from "react";
import {
  useTeacherPreferences,
  useUpdateTeacherPreferences,
} from "../hooks/useTeacher";
import { authApi } from "@/features/auth/api/auth.api";
import { PasswordInput } from "@/features/auth/components/AuthFormParts";
import ActiveSessions from "@/features/auth/components/ActiveSessions";
import { SectionHead } from "../components/TeacherRail";
import { DashboardHeader } from "@/shared/components/layout/DashboardLayout";
import QueryState from "@/shared/components/QueryState";
import { useDocumentTitle } from "@/shared/hooks/useDocumentTitle";
import { notify } from "@/shared/utils/notify";

const TOGGLES = [
  {
    key: "job_alerts_enabled",
    title: "Job alerts",
    hint: "Matching vacancies by email",
  },
  {
    key: "application_updates_enabled",
    title: "Application updates",
    hint: "Status changes on the roles you applied to",
  },
  {
    key: "interview_notifications_enabled",
    title: "Demo-round invites",
    hint: "New demo lecture schedules and reminders",
  },
  {
    key: "employer_interest_enabled",
    title: "Employer interest",
    hint: "When an institute shortlists or unlocks your profile",
  },
  {
    key: "marketing_emails_enabled",
    title: "Newsletter & announcements",
    hint: "Hiring trends, career guides and platform news by email",
  },
];

function Toggle({ checked, onChange, label, disabled }) {
  return (
    <input
      type="checkbox"
      role="switch"
      aria-label={label}
      checked={checked}
      disabled={disabled}
      onChange={(e) => onChange(e.target.checked)}
      className="switch"
    />
  );
}

export default function TeacherSettingsPage() {
  useDocumentTitle("Account settings");
  const query = useTeacherPreferences();
  const update = useUpdateTeacherPreferences();
  const prefs = query.data || {};

  const [password, setPassword] = useState("");
  const [confirm, setConfirm] = useState("");
  const [savingPassword, setSavingPassword] = useState(false);

  const save = (changes) =>
    update.mutate(changes, {
      onSuccess: () => notify.success("Preferences saved"),
      onError: (error) => notify.apiError(error, "Could not save preferences"),
    });

  const handlePassword = async (e) => {
    e.preventDefault();
    if (password.length < 6)
      return notify.error("New password must be at least 6 characters.");
    if (password !== confirm) return notify.error("Passwords do not match.");
    setSavingPassword(true);
    try {
      const res = await authApi.changePassword(password);
      notify.success(res.message || "Password updated successfully.");
      setPassword("");
      setConfirm("");
    } catch (error) {
      notify.apiError(error, "Failed to update password.");
    } finally {
      setSavingPassword(false);
    }
  };

  return (
    <div>
      <DashboardHeader
        title="Settings"
        subtitle="Visibility, alerts, password and signed-in devices"
      />

      <div
        className="dash-rows"
        style={{ gridTemplateColumns: "minmax(0, 1fr) minmax(0, 1fr)" }}
      >
        <div className="dash-cell">
          <div>
            <SectionHead title="Visibility & alerts" />
            <QueryState query={query} loadingLabel="Loading preferences" skeleton="kv">
              <div className="settings-list">
                <div className="settings-row">
                  <div>
                    <div className="t">Visible to institutes</div>
                    <div className="d">
                      Show your profile in the faculty directory
                    </div>
                  </div>
                  <Toggle
                    label="Visible to institutes"
                    checked={prefs.profile_visibility !== "HIDDEN"}
                    disabled={update.isPending}
                    onChange={(on) =>
                      save({
                        profile_visibility: on
                          ? "PUBLIC_VERIFIED_EMPLOYERS"
                          : "HIDDEN",
                      })
                    }
                  />
                </div>
                {TOGGLES.map((t) => (
                  <div key={t.key} className="settings-row">
                    <div>
                      <div className="t">{t.title}</div>
                      <div className="d">{t.hint}</div>
                    </div>
                    <Toggle
                      label={t.title}
                      checked={prefs[t.key] !== false}
                      disabled={update.isPending}
                      onChange={(on) => save({ [t.key]: on })}
                    />
                  </div>
                ))}
              </div>
            </QueryState>
          </div>
        </div>
        <div className="dash-cell">
          <div>
          <SectionHead title="Password" />
          <div className="card">
            <form onSubmit={handlePassword}>
              <div className="form-group">
                <label className="form-label" htmlFor="ts-new">
                  New password
                </label>
                <PasswordInput
                  id="ts-new"
                  value={password}
                  onChange={setPassword}
                  autoComplete="new-password"
                />
              </div>
              <div className="form-group">
                <label className="form-label" htmlFor="ts-confirm">
                  Confirm new password
                </label>
                <PasswordInput
                  id="ts-confirm"
                  value={confirm}
                  onChange={setConfirm}
                  autoComplete="new-password"
                />
              </div>
              <button
                type="submit"
                className="btn btn-black"
                disabled={savingPassword}
              >
                {savingPassword ? "Updating…" : "Update password"}
              </button>
            </form>
          </div>
          </div>

          <ActiveSessions />
        </div>
      </div>
    </div>
  );
}
