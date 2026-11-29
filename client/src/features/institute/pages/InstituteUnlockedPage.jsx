import { Link } from "react-router";
import { Phone, Mail, FileText } from "lucide-react";
import { useUnlockedTeachers } from "../hooks/useInstitute";
import { TeacherAvatar } from "@/features/faculty/components/TeacherCard";
import { DashboardHeader } from "@/shared/components/layout/DashboardLayout";
import QueryState from "@/shared/components/QueryState";
import { useDocumentTitle } from "@/shared/hooks/useDocumentTitle";
import { useIncremental } from "@/shared/hooks/useListWindow";
import { LoadMore } from "@/shared/components/ui/Pager";
import { useListFilter } from "@/shared/hooks/useListFilter";
import ListToolbar, { NoMatches, humanize } from "@/shared/components/ui/ListToolbar";

export default function InstituteUnlockedPage() {
  useDocumentTitle("Unlocked contacts");
  const query = useUnlockedTeachers();
  const teachers = query.data || [];
  const contactFilter = useListFilter(teachers, { search: (t) => [t.name, t.email, t.phone, t.qualification].join(" "), fields: { subject: (t) => t.primary_subject } });
  const shown = useIncremental(contactFilter.filtered, 24, contactFilter.key);

  return (
    <div>
      <DashboardHeader
        title="Unlocked contacts"
        subtitle="Phone, email and resume for teachers you unlocked"
      />

      <QueryState query={query} loadingLabel="Loading unlocked contacts" skeleton="cards">
        <ListToolbar filter={contactFilter} placeholder="Search name, email or phone" label="contacts" selects={[{ key: "subject", label: "Subjects" }]} />
        <NoMatches filter={contactFilter} />
        {teachers.length === 0 ? (
          <div className="empty-state-card">
            <h3>No unlocked contacts yet</h3>
            <p>
              Unlock a verified teacher from talent discovery to see their
              phone, email and resume here.
            </p>
            <Link to="/institute/talent" className="btn btn-outline btn-sm">
              Discover talent
            </Link>
          </div>
        ) : (
          <>
            <div
              style={{
                display: "grid",
                gridTemplateColumns:
                  "repeat(auto-fill, minmax(min(100%, 300px), 1fr))",
                gap: 12,
              }}
            >
              {shown.visible.map((t) => (
                <article key={t.id} className="faculty-card">
                  <div className="body">
                    <Link
                      to={`/faculty/${t.id}`}
                      style={{
                        display: "flex",
                        gap: 12,
                        alignItems: "center",
                        color: "var(--text-primary)",
                      }}
                    >
                      <TeacherAvatar teacher={t} size={44} />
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
                            fontSize: 15.5,
                            fontWeight: 600,
                            whiteSpace: "nowrap",
                            overflow: "hidden",
                            textOverflow: "ellipsis",
                          }}
                        >
                          {t.name}
                        </span>
                        <span
                          style={{ fontSize: 13, color: "var(--text-muted)" }}
                        >
                          {[t.primary_subject, t.qualification]
                            .filter(Boolean)
                            .join(" · ")}
                        </span>
                      </span>
                    </Link>
                    <dl className="kv-list" style={{ wordBreak: "break-all" }}>
                      <div>
                        <dt
                          style={{
                            display: "flex",
                            alignItems: "center",
                            gap: 6,
                          }}
                        >
                          <Phone size={14} aria-hidden="true" /> Phone
                        </dt>
                        <dd>
                          {t.phone ? (
                            <a
                              href={`tel:${t.phone}`}
                              style={{ color: "var(--text-primary)" }}
                            >
                              {t.phone}
                            </a>
                          ) : (
                            "Not provided"
                          )}
                        </dd>
                      </div>
                      <div>
                        <dt
                          style={{
                            display: "flex",
                            alignItems: "center",
                            gap: 6,
                          }}
                        >
                          <Mail size={14} aria-hidden="true" /> Email
                        </dt>
                        <dd>
                          <a
                            href={`mailto:${t.email}`}
                            style={{ color: "var(--text-primary)" }}
                          >
                            {t.email}
                          </a>
                        </dd>
                      </div>
                    </dl>
                  </div>
                  <div className="foot">
                    <span className="status-dot" data-tone="green">
                      Unlocked
                    </span>
                    {t.resume_url ? (
                      <a
                        href={t.resume_url}
                        target="_blank"
                        rel="noreferrer noopener"
                        className="btn btn-outline btn-sm"
                        style={{ minHeight: 32, height: 32 }}
                      >
                        <FileText size={14} aria-hidden="true" /> Resume
                      </a>
                    ) : (
                      <span
                        style={{ fontSize: 12.5, color: "var(--text-faint)" }}
                      >
                        No resume yet
                      </span>
                    )}
                  </div>
                </article>
              ))}
            </div>
            <LoadMore {...shown} label="contacts" />
          </>
        )}
      </QueryState>
    </div>
  );
}
