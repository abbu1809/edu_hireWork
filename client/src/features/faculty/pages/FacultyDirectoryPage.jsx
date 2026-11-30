import { useState } from "react";
import { useSearchParams } from "react-router";
import { Search } from "lucide-react";
import { usePublicFaculty } from "../hooks/useFaculty";
import TeacherCard from "../components/TeacherCard";
import QueryState from "@/shared/components/QueryState";
import { useDebouncedValue } from "@/shared/hooks/useDebouncedValue";
import { useShortlist } from "@/shared/hooks/useLocalSet";
import { useAuth } from "@/features/auth/hooks/useAuth";
import { useSeo } from "@/shared/seo/useSeo";
import { breadcrumbSchema, itemListSchema } from "@/shared/seo/schema";
import { POPULAR_SUBJECTS } from "@/shared/constants/options";
import { TRACKS, teacherTrack } from "@/shared/utils/subject";
import { useIncremental } from "@/shared/hooks/useListWindow";
import { LoadMore } from "@/shared/components/ui/Pager";

const CRUMBS = [
  { name: "Home", path: "/" },
  { name: "Faculty directory", path: "/faculty" },
];

/** Public faculty directory at /faculty (professional details only; contacts stay masked). */
export default function FacultyDirectoryPage() {
  const [params, setParams] = useSearchParams();
  const [search, setSearch] = useState(params.get("search") || "");
  const subject = params.get("subject") || "";
  const track = params.get("track") || "";
  const { role } = useAuth();
  const canShortlist = role === "institute";
  const onlyShortlist = canShortlist && params.get("shortlist") === "1";
  const shortlist = useShortlist();

  const query = usePublicFaculty({
    search: useDebouncedValue(search.trim()),
    subject,
  });
  const teachers = (query.data || []).filter(
    (t) =>
      (!track || teacherTrack(t) === track) &&
      (!onlyShortlist || shortlist.has(t.id)),
  );
  const shown = useIncremental(
    teachers,
    24,
    `${track}|${subject}|${search}|${onlyShortlist}`,
  );

  useSeo({
    title: subject
      ? `Verified ${subject} Teachers & Faculty`
      : "Verified Faculty Directory — JEE, NEET & School Teachers",
    description:
      "Find KYC-verified Physics, Chemistry, Mathematics and Biology faculty for IIT-JEE, NEET and school coaching. Filter by track and subject and shortlist for your vacancies.",
    path: "/faculty",
    jsonLd: [
      breadcrumbSchema(CRUMBS),
      itemListSchema(
        "Verified faculty",
        teachers.map((t) => ({ name: t.name, path: `/faculty/${t.id}` })),
      ),
    ],
  });

  const setParam = (key, value) => {
    const next = new URLSearchParams(params);
    value ? next.set(key, value) : next.delete(key);
    setParams(next, { replace: true });
  };

  return (
    <div>
      <section
        className="fk-container"
        style={{
          paddingTop: "clamp(40px,6vw,64px)",
          paddingBottom: 20,
          display: "flex",
          flexDirection: "column",
          gap: 20,
        }}
      >
        <div
          style={{
            display: "flex",
            flexWrap: "wrap",
            justifyContent: "space-between",
            alignItems: "flex-end",
            gap: 16,
          }}
        >
          <div
            style={{
              display: "flex",
              flexDirection: "column",
              gap: 8,
              maxWidth: 560,
            }}
          >
            <span className="kicker">Faculty directory</span>
            <h1 className="page-title">Verified faculty, ready to teach</h1>
            <p
              style={{
                fontSize: 15,
                lineHeight: 1.6,
                color: "var(--text-muted)",
              }}
            >
              {canShortlist
                ? "Filter by track and subject, review profiles and shortlist for your vacancies."
                : "Filter by track and subject and review verified teaching profiles."}
            </p>
          </div>
          {canShortlist && (
            <button
              type="button"
              className={`btn ${onlyShortlist ? "btn-black" : "btn-outline"}`}
              aria-pressed={onlyShortlist}
              onClick={() => setParam("shortlist", onlyShortlist ? "" : "1")}
            >
              Shortlist
              <span
                style={{
                  background: onlyShortlist ? "#FAFAFA" : "#09090B",
                  color: onlyShortlist ? "#09090B" : "#FAFAFA",
                  borderRadius: 999,
                  fontSize: 11,
                  padding: "1px 7px",
                }}
              >
                {shortlist.ids.size}
              </span>
            </button>
          )}
        </div>

        <div
          style={{
            display: "flex",
            flexWrap: "wrap",
            gap: 8,
            alignItems: "center",
          }}
          role="search"
        >
          <label className="search-field" style={{ flexBasis: 240 }}>
            <Search size={16} aria-hidden="true" />
            <input
              type="search"
              value={search}
              placeholder="Search by name, subject, city or qualification"
              aria-label="Search faculty"
              style={{ height: 44 }}
              onChange={(e) => {
                setSearch(e.target.value);
                setParam("search", e.target.value.trim());
              }}
            />
          </label>
          <div className="segmented" role="tablist" aria-label="Track">
            {["", ...TRACKS].map((t) => (
              <button
                key={t || "all"}
                type="button"
                role="tab"
                aria-selected={track === t}
                style={{ padding: "7px 12px" }}
                onClick={() => setParam("track", t)}
              >
                {t || "All tracks"}
              </button>
            ))}
          </div>
        </div>

        <div
          style={{
            display: "flex",
            gap: 6,
            overflowX: "auto",
            paddingBottom: 2,
          }}
        >
          {["", ...POPULAR_SUBJECTS].map((s) => (
            <button
              key={s || "all"}
              type="button"
              className="chip"
              aria-pressed={subject === s}
              onClick={() => setParam("subject", s)}
            >
              {s || "All subjects"}
            </button>
          ))}
        </div>
      </section>

      <section
        className="fk-container"
        style={{ paddingTop: 8, paddingBottom: 96 }}
      >
        <QueryState query={query} loadingLabel="Loading faculty" skeleton="cards">
          {teachers.length === 0 ? (
            <div className="empty-state-card">
              <h3>
                {onlyShortlist
                  ? "Your shortlist is empty"
                  : "No faculty match these filters"}
              </h3>
              <p>
                {onlyShortlist
                  ? "Tap Shortlist on a profile to keep it here."
                  : "Try another subject or track."}
              </p>
            </div>
          ) : (
            <>
              <div
                style={{
                  display: "grid",
                  gridTemplateColumns:
                    "repeat(auto-fill, minmax(min(100%, 320px), 1fr))",
                  gap: 12,
                }}
              >
                {shown.visible.map((t) => (
                  <TeacherCard key={t.id} teacher={t} />
                ))}
              </div>
              <LoadMore {...shown} label="teachers" />
            </>
          )}
        </QueryState>
      </section>
    </div>
  );
}
