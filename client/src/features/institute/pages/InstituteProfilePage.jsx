import { useEffect, useState } from "react";
import { useAuth } from "@/features/auth/hooks/useAuth";
import { useUpdateInstituteProfile } from "../hooks/useInstitute";
import { DashboardHeader } from "@/shared/components/layout/DashboardLayout";
import { useDocumentTitle } from "@/shared/hooks/useDocumentTitle";
import { notify } from "@/shared/utils/notify";
import ActiveSessions from "@/features/auth/components/ActiveSessions";
import { SectionHead } from "@/shared/components/ui/Rail";

const FIELDS = [
  ["institute_name", "Institute name", "text", "organization"],
  ["tagline", "Tagline", "text"],
  ["institute_type", "Institute type", "text"],
  ["contact_person", "Contact person", "text", "name"],
  ["phone", "Contact phone", "tel", "tel"],
  ["website", "Website", "url", "url"],
  ["city", "Main campus city", "text", "address-level2"],
  ["state", "State", "text", "address-level1"],
  ["location", "Campus address", "text", "street-address"],
  ["student_count", "Student strength", "text"],
  ["faculty_count", "Faculty count", "text"],
  ["established_year", "Established year", "text"],
];

const toForm = (user) =>
  Object.fromEntries(
    [...FIELDS.map(([key]) => key), "description"].map((key) => [
      key,
      user?.[key] ?? "",
    ]),
  );

export default function InstituteProfilePage() {
  useDocumentTitle("Institute profile");
  const { currentUser } = useAuth();
  const update = useUpdateInstituteProfile();
  const [form, setForm] = useState(() => toForm(currentUser));

  useEffect(() => {
    setForm(toForm(currentUser));
  }, [currentUser?.id, currentUser?.updated_at]); // eslint-disable-line react-hooks/exhaustive-deps

  const handleSubmit = (e) => {
    e.preventDefault();
    if (String(form.institute_name).trim().length < 2)
      return notify.error("Please enter the institute name.");
    const payload = Object.fromEntries(
      Object.entries(form).map(([k, v]) => [
        k,
        typeof v === "string" ? v.trim() : v,
      ]),
    );
    update.mutate(payload, {
      onSuccess: () => notify.success("Institute profile updated"),
      onError: (error) => notify.apiError(error, "Failed to update profile."),
    });
  };

  return (
    <div>
      <DashboardHeader
        title="Institute profile"
        subtitle="Details teachers see on your vacancies, plus email and sign-in settings"
      />

      <div className="dash-rows">
        <div className="dash-cell">
          <div>
            <SectionHead title="Institute details" />
            <div className="card">
              <form onSubmit={handleSubmit}>
                <div className="grid grid-cols-1 gap-x-4 md:grid-cols-2">
                  {FIELDS.map(([key, label, type, autoComplete]) => (
                    <div className="form-group" key={key}>
                      <label className="form-label" htmlFor={`ip-${key}`}>
                        {label}
                      </label>
                      <input
                        id={`ip-${key}`}
                        type={type}
                        className="input-field"
                        autoComplete={autoComplete}
                        value={form[key]}
                        onChange={(e) =>
                          setForm({ ...form, [key]: e.target.value })
                        }
                      />
                    </div>
                  ))}
                </div>

                <div className="form-group">
                  <label className="form-label" htmlFor="ip-email">
                    Official contact email
                  </label>
                  <input
                    id="ip-email"
                    type="email"
                    className="input-field"
                    value={currentUser?.email || ""}
                    disabled
                  />
                </div>

                <div className="form-group">
                  <label className="form-label" htmlFor="ip-description">
                    About the institute
                  </label>
                  <textarea
                    id="ip-description"
                    className="input-field"
                    rows={4}
                    placeholder="Courses, results, teaching culture, campuses"
                    value={form.description}
                    onChange={(e) =>
                      setForm({ ...form, description: e.target.value })
                    }
                  />
                </div>

                <button
                  type="submit"
                  className="btn btn-primary"
                  disabled={update.isPending}
                >
                  {update.isPending ? "Saving…" : "Save changes"}
                </button>
              </form>
            </div>
          </div>
        </div>

        <div className="dash-cell">
          <div>
            <SectionHead title="Email notifications" />
            <div className="settings-list">
              {[
                [
                  "email_notifications_enabled",
                  "Applicant & hiring emails",
                  "New applications and mediator recommendations",
                ],
                [
                  "marketing_emails_enabled",
                  "Newsletter & announcements",
                  "Recruiter guides, hiring trends and platform news",
                ],
              ].map(([key, title, hint]) => (
                <div key={key} className="settings-row">
                  <div>
                    <div className="t">{title}</div>
                    <div className="d">{hint}</div>
                  </div>
                  <input
                    type="checkbox"
                    role="switch"
                    className="switch"
                    aria-label={title}
                    checked={currentUser?.[key] !== false}
                    disabled={update.isPending}
                    onChange={(e) =>
                      update.mutate(
                        { [key]: e.target.checked },
                        {
                          onSuccess: () =>
                            notify.success("Email preferences saved"),
                          onError: (error) =>
                            notify.apiError(
                              error,
                              "Could not save preferences",
                            ),
                        },
                      )
                    }
                  />
                </div>
              ))}
            </div>
            <p
              style={{
                fontSize: 12.5,
                color: "var(--text-muted)",
                margin: "8px 2px 0",
              }}
            >
              Security emails and payment receipts are always sent.
            </p>
          </div>
          <ActiveSessions />
        </div>
      </div>
    </div>
  );
}
