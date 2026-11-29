import { createBaseModel } from "./baseModel.js";
import { unwrap } from "../utils/ApiError.js";
import { serviceDb } from "../config/supabase.js";

const base = createBaseModel("interviews", { orderBy: "scheduled_at", ascending: true });

// A demo is pointless once its application is closed, whatever the interviews row says.
const CLOSED = { REJECTED: "Application rejected", WITHDRAWN: "Application withdrawn" };

/** Marks a scheduled demo as cancelled when its application has been closed (covers rows from before auto-cancel existed). */
const withEffectiveStatus = (row) => {
  const appStatus = row.application?.status;
  const reason = CLOSED[appStatus];
  const { application, ...rest } = row;
  if (reason && rest.status === "SCHEDULED") return { ...rest, status: "CANCELLED", cancel_reason: reason, application_status: appStatus };
  return { ...rest, application_status: appStatus || null };
};

const listBy = async (db, column, value) => {
  const { data, error } = await db
    .from("interviews")
    .select("*, application:applications(status)")
    .eq(column, value)
    .order("scheduled_at", { ascending: true });
  if (!error) return (data || []).map(withEffectiveStatus);
  // Embedding can fail if the relationship isn't exposed; the plain list still works.
  return unwrap(await db.from("interviews").select("*").eq(column, value).order("scheduled_at", { ascending: true })) || [];
};

export const InterviewModel = {
  ...base,
  listByTeacher: (db, teacherId) => listBy(db, "teacher_id", teacherId),
  listByInstitute: (db, instituteId) => listBy(db, "institute_id", instituteId),

  /**
   * Cancels still-pending demos for an application that was rejected or withdrawn.
   * Uses the service client because a withdrawing teacher can't update institute-owned rows;
   * callers must have already authorized access to the application.
   */
  async cancelPendingForApplication(applicationId, reason) {
    const { error } = await serviceDb
      .from("interviews")
      .update({ status: "CANCELLED", notes: reason, updated_at: new Date().toISOString() })
      .eq("application_id", applicationId)
      .eq("status", "SCHEDULED");
    if (error) console.warn("[interviews] could not cancel demos for application", applicationId, error.message);
  },
};
