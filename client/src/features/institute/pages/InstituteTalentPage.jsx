import { useState } from "react";
import { Lock, Mail, Phone, Search } from "lucide-react";
import { useTalentPool } from "../hooks/useInstitute";
import TeacherCard from "@/features/faculty/components/TeacherCard";
import UnlockAction from "@/features/faculty/components/UnlockAction";
import { DashboardHeader } from "@/shared/components/layout/DashboardLayout";
import QueryState from "@/shared/components/QueryState";
import { useDebouncedValue } from "@/shared/hooks/useDebouncedValue";
import { useDocumentTitle } from "@/shared/hooks/useDocumentTitle";
import { POPULAR_SUBJECTS } from "@/shared/constants/options";
import { useIncremental } from "@/shared/hooks/useListWindow";
import { LoadMore } from "@/shared/components/ui/Pager";

export default function InstituteTalentPage() {
  useDocumentTitle("Talent discovery");
  const [subject, setSubject] = useState("");
  const [city, setCity] = useState("");
  const query = useTalentPool({
    subject,
    city: useDebouncedValue(city.trim()),
  });
  const teachers = query.data?.teachers || [];
  const shown = useIncremental(teachers, 24, `${subject}|${city}`);

  return (
    <div>
      <DashboardHeader
        title="Talent discovery"
        subtitle="Verified teachers you can shortlist and unlock"
      />

      <div
        style={{
          display: "flex",
          flexDirection: "column",
          gap: 10,
          marginBottom: 16,
        }}
      >
        <label className="search-field">
          <Search size={16} aria-hidden="true" />
          <input
            type="search"
            value={city}
            onChange={(e) => setCity(e.target.value)}
            placeholder="Filter by city"
            aria-label="City"
            style={{ height: 42 }}
          />
        </label>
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
              onClick={() => setSubject(s)}
            >
              {s || "All subjects"}
            </button>
          ))}
        </div>
      </div>

      <QueryState query={query} loadingLabel="Loading talent pool" skeleton="cards">
        {teachers.length === 0 ? (
          <div className="empty-state-card">
            <h3>No faculty match these filters</h3>
            <p>Try another subject or clear the city.</p>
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
              {shown.visible.map((teacher) => (
                <TeacherCard
                  key={teacher.id}
                  teacher={teacher}
                  action={
                    <UnlockAction
                      teacher={teacher}
                      isUnlocked={teacher.is_unlocked}
                      compact
                    />
                  }
                >
                  {teacher.is_unlocked ? (
                    <div
                      className="info-panel"
                      style={{
                        background: "var(--color-brand-light-tint)",
                        borderColor: "var(--color-brand-tint-border)",
                        wordBreak: "break-all",
                      }}
                    >
                      <span
                        style={{
                          display: "flex",
                          gap: 8,
                          alignItems: "center",
                        }}
                      >
                        <Phone size={14} aria-hidden="true" />{" "}
                        {teacher.phone ? (
                          <a href={`tel:${teacher.phone}`}>{teacher.phone}</a>
                        ) : (
                          "Not provided"
                        )}
                      </span>
                      <span
                        style={{
                          display: "flex",
                          gap: 8,
                          alignItems: "center",
                        }}
                      >
                        <Mail size={14} aria-hidden="true" />{" "}
                        <a href={`mailto:${teacher.email}`}>{teacher.email}</a>
                      </span>
                    </div>
                  ) : (
                    <div
                      className="info-panel"
                      style={{
                        display: "flex",
                        gap: 8,
                        alignItems: "center",
                        color: "var(--text-muted)",
                      }}
                    >
                      <Lock size={14} aria-hidden="true" /> Contact hidden until
                      unlocked
                      {teacher.expected_ctc && (
                        <span style={{ marginLeft: "auto" }} className="mono">
                          {teacher.expected_ctc}
                        </span>
                      )}
                    </div>
                  )}
                </TeacherCard>
              ))}
            </div>
            <LoadMore {...shown} label="teachers" />
          </>
        )}
      </QueryState>
    </div>
  );
}
