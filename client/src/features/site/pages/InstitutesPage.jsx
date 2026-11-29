import { Link } from "react-router";
import { Building, MapPin, Users, Globe, Check, Star } from "lucide-react";
import { usePublicInstitutes } from "../hooks/useSite";
import EmptyState from "@/shared/components/EmptyState";
import QueryState from "@/shared/components/QueryState";
import { useSeo } from "@/shared/seo/useSeo";
import { breadcrumbSchema } from "@/shared/seo/schema";

const CRUMBS = [
  { name: "Home", path: "/" },
  { name: "Partner institutes", path: "/institutes" },
];
import { autoGrid, initialOf, isVerifiedProfile } from "@/shared/utils/format";
import { useIncremental } from "@/shared/hooks/useListWindow";
import { LoadMore } from "@/shared/components/ui/Pager";

/** Public list of partner institutes at /institutes. */
export default function InstitutesPage() {
  const query = usePublicInstitutes();
  const institutes = query.data || [];
  const shown = useIncremental(institutes, 24);

  useSeo({
    title: "Partner coaching institutes & schools",
    description:
      "Coaching institutes and schools across India hiring verified IIT-JEE, NEET and K-12 faculty through FacultyKart.",
    path: "/institutes",
    jsonLd: breadcrumbSchema(CRUMBS),
  });

  return (
    <div className="page-container">
      <div className="page-head">
        <span className="kicker">Partner institutes</span>
        <h1>Institutes hiring on FacultyKart</h1>
        <p>
          Coaching institutes and schools recruiting verified faculty through
          FacultyKart.
        </p>
      </div>

      <QueryState query={query} loadingLabel="Loading institutes..." skeleton="cards">
        {institutes.length === 0 ? (
          <EmptyState
            icon={Building}
            title="No partner institutes listed yet"
            action={
              <Link
                to="/auth?mode=signup&role=institute"
                className="btn btn-primary"
              >
                Register your institute
              </Link>
            }
          >
            Be the first institution to post vacancies and hire verified
            faculty.
          </EmptyState>
        ) : (
          <>
            <div style={autoGrid("320px")}>
              {shown.visible.map((inst) => (
                <div key={inst.id} className="card">
                  <div
                    style={{
                      display: "flex",
                      alignItems: "center",
                      gap: "1rem",
                      marginBottom: "1rem",
                    }}
                  >
                    <div
                      style={{
                        width: "44px",
                        height: "44px",
                        flexShrink: 0,
                        borderRadius: "11px",
                        background: "var(--color-brand-light)",
                        color: "var(--color-brand-green)",
                        display: "flex",
                        alignItems: "center",
                        justifyContent: "center",
                        fontWeight: 600,
                        fontSize: "1.2rem",
                      }}
                    >
                      {initialOf(inst.institute_name, "I")}
                    </div>
                    <div style={{ minWidth: 0 }}>
                      <h3 style={{ fontSize: "1.1rem", fontWeight: 600 }}>
                        {inst.institute_name}
                      </h3>
                      {inst.institute_type && (
                        <div
                          style={{
                            fontSize: "0.82rem",
                            color: "var(--text-secondary)",
                          }}
                        >
                          {inst.institute_type}
                        </div>
                      )}
                    </div>
                  </div>
                  <div
                    style={{
                      display: "flex",
                      gap: "0.5rem",
                      flexWrap: "wrap",
                      marginBottom: "1rem",
                    }}
                  >
                    {isVerifiedProfile(inst) && (
                      <span className="badge badge-verified">
                        <Check size={13} aria-hidden="true" /> Verified
                      </span>
                    )}
                    {inst.featured_on_homepage && (
                      <span className="badge badge-gold">
                        <Star size={13} aria-hidden="true" /> Featured
                      </span>
                    )}
                  </div>
                  {inst.tagline && (
                    <p
                      style={{
                        fontSize: "0.88rem",
                        color: "var(--text-secondary)",
                        marginBottom: "1rem",
                      }}
                    >
                      {inst.tagline}
                    </p>
                  )}
                  <div
                    style={{
                      display: "flex",
                      flexDirection: "column",
                      gap: "0.25rem",
                      fontSize: "0.85rem",
                      color: "var(--text-secondary)",
                    }}
                  >
                    {(inst.city || inst.location) && (
                      <span
                        style={{
                          display: "inline-flex",
                          alignItems: "center",
                          gap: "0.25rem",
                        }}
                      >
                        <MapPin size={14} /> {inst.location || inst.city}
                      </span>
                    )}
                    {inst.student_count && (
                      <span
                        style={{
                          display: "inline-flex",
                          alignItems: "center",
                          gap: "0.25rem",
                        }}
                      >
                        <Users size={14} /> {inst.student_count} students
                      </span>
                    )}
                    {inst.website && (
                      <a
                        href={
                          /^https?:\/\//.test(inst.website)
                            ? inst.website
                            : `https://${inst.website}`
                        }
                        target="_blank"
                        rel="noreferrer noopener"
                        style={{
                          display: "inline-flex",
                          alignItems: "center",
                          gap: "0.25rem",
                          color: "var(--color-brand-accent)",
                        }}
                      >
                        <Globe size={14} /> Website
                      </a>
                    )}
                  </div>
                </div>
              ))}
            </div>
            <LoadMore {...shown} label="institutes" />
          </>
        )}
      </QueryState>
    </div>
  );
}
