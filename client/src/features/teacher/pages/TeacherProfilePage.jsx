import { useEffect, useState } from "react";
import { ShieldCheck, Upload, FileText, Trash2, ExternalLink, Camera, Plus, X } from "lucide-react";
import { useAuth } from "@/features/auth/hooks/useAuth";
import { teacherApi } from "../api/teacher.api";
import { useDeleteDocument, useMyDocuments, useUpdateTeacherProfile, useUploadDocument } from "../hooks/useTeacher";
import { DashboardHeader } from "@/shared/components/layout/DashboardLayout";
import ProfileCompletionCard from "@/shared/components/ProfileCompletionCard";
import QueryState from "@/shared/components/QueryState";
import { useDocumentTitle } from "@/shared/hooks/useDocumentTitle";
import { notify } from "@/shared/utils/notify";
import { useConfirm } from "@/shared/components/ConfirmDialog";
import { formatDate, initialOf, isVerifiedProfile } from "@/shared/utils/format";
import { SUBJECTS } from "@/shared/constants/options";

const MAX_BYTES = 10 * 1024 * 1024;

const DOC_LABELS = {
  RESUME: "Resume",
  KYC: "KYC / ID Proof",
  CERTIFICATE: "Degree / Certificate",
  EXPERIENCE_LETTER: "Experience letter",
  PORTFOLIO: "Portfolio",
  PHOTO: "Profile photo",
};

const toForm = (user) => ({
  name: user?.name || "",
  phone: user?.phone || "",
  primary_subject: user?.primary_subject || user?.subjects?.[0] || "",
  subjects: user?.subjects || [],
  qualification: user?.qualification || "",
  experience_years: user?.experience_years ?? "",
  current_organization: user?.current_organization || "",
  current_designation: user?.current_designation || "",
  city: user?.city || "",
  headline: user?.headline || "",
  expected_ctc: user?.expected_ctc || "",
  demo_video_url: user?.demo_video_url || "",
  bio: user?.bio || "",
});

function UploadButton({ label, accept, documentType, uploadingType, onUpload, variant = "btn-outline", icon: Icon = Upload }) {
  const busy = uploadingType === documentType;
  return (
    <label className={`btn ${variant}`} style={{ width: "100%", cursor: busy ? "wait" : "pointer", display: "flex", justifyContent: "center" }}>
      <Icon size={16} /> {busy ? "Uploading to Secure Storage..." : label}
      <input
        type="file"
        accept={accept}
        style={{ display: "none" }}
        disabled={Boolean(uploadingType)}
        onChange={(e) => {
          const file = e.target.files?.[0];
          e.target.value = "";
          if (file) onUpload(file, documentType);
        }}
      />
    </label>
  );
}

/** Chosen subjects as removable chips, plus a search box to add from the full list (93 chips would swamp the form). */
function SubjectPicker({ value, onChange }) {
  const [query, setQuery] = useState("");
  const needle = query.trim().toLowerCase();
  const matches = needle ? SUBJECTS.filter((s) => !value.includes(s) && s.toLowerCase().includes(needle)).slice(0, 12) : [];
  const add = (s) => { onChange([...value, s]); setQuery(""); };
  return (
    <div style={{ display: "flex", flexDirection: "column", gap: 10 }}>
      {value.length > 0 && (
        <div style={{ display: "flex", flexWrap: "wrap", gap: 6 }}>
          {value.map((s) => (
            <button key={s} type="button" className="chip chip-select" aria-pressed="true" aria-label={`Remove ${s}`} onClick={() => onChange(value.filter((x) => x !== s))}>
              {s} <X size={13} aria-hidden="true" />
            </button>
          ))}
        </div>
      )}
      <input
        id="tp-subjects"
        type="search"
        className="input-field"
        placeholder="Search subjects, e.g. Economics, Sanskrit, Robotics"
        value={query}
        onChange={(e) => setQuery(e.target.value)}
        onKeyDown={(e) => { if (e.key === "Enter") { e.preventDefault(); if (matches[0]) add(matches[0]); } }}
        autoComplete="off"
      />
      {needle && (
        <div style={{ display: "flex", flexWrap: "wrap", gap: 6 }}>
          {matches.length ? matches.map((s) => (
            <button key={s} type="button" className="chip" onClick={() => add(s)}>
              <Plus size={13} aria-hidden="true" /> {s}
            </button>
          )) : <span style={{ fontSize: 13, color: "var(--text-muted)" }}>No match. Pick &quot;Other&quot; if your subject isn&apos;t listed.</span>}
        </div>
      )}
    </div>
  );
}

export default function TeacherProfilePage() {
  useDocumentTitle("Profile & KYC");
  const { currentUser } = useAuth();
  const [profileForm, setProfileForm] = useState(() => toForm(currentUser));
  const updateProfile = useUpdateTeacherProfile();
  const upload = useUploadDocument();
  const deleteDoc = useDeleteDocument();
  const documentsQuery = useMyDocuments();
  const confirm = useConfirm();

  // Refill the form when the session user loads or changes.
  useEffect(() => {
    setProfileForm(toForm(currentUser));
  }, [currentUser?.id, currentUser?.updated_at]); // eslint-disable-line react-hooks/exhaustive-deps

  const set = (field) => (e) => setProfileForm({ ...profileForm, [field]: e.target.value });

  const handleProfileSave = (e) => {
    e.preventDefault();
    if (profileForm.name.trim().length < 2) return notify.error("Please enter your full name.");
    const payload = { ...profileForm, experience_years: profileForm.experience_years === "" ? undefined : Number(profileForm.experience_years) };
    if (!payload.primary_subject) delete payload.primary_subject;
    // Primary subject always counts as one of the subjects taught (job matching searches `subjects`).
    payload.subjects = [...new Set([profileForm.primary_subject, ...profileForm.subjects].filter(Boolean))];
    updateProfile.mutate(payload, {
      onSuccess: () => notify.success("Faculty profile updated"),
      onError: (error) => notify.apiError(error, "Failed to update profile."),
    });
  };

  const handleUpload = (file, documentType) => {
    if (file.size > MAX_BYTES) return notify.error("File size exceeds 10MB limit.");
    upload.mutate(
      { file, documentType },
      {
        onSuccess: () =>
          notify.success(
            documentType === "RESUME"
              ? "Resume uploaded and synced with your verified profile."
              : documentType === "PHOTO"
                ? "Profile photo updated."
                : `${DOC_LABELS[documentType]} uploaded. Our team will review it within 24-48 hours.`
          ),
        onError: (error) => notify.apiError(error, "Upload failed."),
      }
    );
  };

  const openDocument = async (doc) => {
    // Open the tab synchronously so pop-up blockers allow it, then point it at the signed URL.
    const tab = window.open("", "_blank");
    if (tab) tab.opener = null;
    try {
      const { url } = doc === "resume" ? await teacherApi.myResumeUrl() : await teacherApi.documentUrl(doc.id);
      if (tab) tab.location.href = url;
      else window.location.assign(url);
    } catch (error) {
      tab?.close();
      notify.apiError(error, "Could not open this file.");
    }
  };

  const handleDelete = async (doc) => {
    const ok = await confirm({
      title: "Remove document?",
      message: `"${doc.name}" will be deleted from secure storage. You can upload it again later.`,
      confirmLabel: "Remove",
      tone: "danger",
    });
    if (!ok) return;
    deleteDoc.mutate(doc.id, {
      onSuccess: () => notify.info("Document removed"),
      onError: (error) => notify.apiError(error, "Failed to delete document."),
    });
  };

  const verified = isVerifiedProfile(currentUser);
  const uploadingType = upload.isPending ? upload.variables?.documentType : null;
  const documents = (documentsQuery.data || []).filter((d) => d.document_type !== "PHOTO");

  return (
    <div>
      <DashboardHeader title="Profile & KYC" subtitle="Your teaching profile, verification documents and resume" />

      <ProfileCompletionCard
        role="teacher"
        percent={currentUser?.profile_completion_percent ?? 0}
        missingItems={currentUser?.missing_profile_items || []}
        actionUrl="/teacher/profile"
      />

      <div className="grid grid-cols-1 gap-8 lg:grid-cols-2">
        {/* Left: Edit Profile Form */}
        <div className="card">
          <h3 className="card-title" style={{ marginBottom: "1.25rem" }}>
            Professional information
          </h3>
          <form onSubmit={handleProfileSave}>
            <div className="form-group">
              <label className="form-label" htmlFor="tp-name">
                Full name
              </label>
              <input id="tp-name" type="text" className="input-field" autoComplete="name" value={profileForm.name} onChange={set("name")} />
            </div>

            <div className="grid grid-cols-1 gap-x-4 sm:grid-cols-2">
              <div className="form-group">
                <label className="form-label" htmlFor="tp-phone">
                  Mobile number
                </label>
                <input id="tp-phone" type="tel" className="input-field" autoComplete="tel" value={profileForm.phone} onChange={set("phone")} />
              </div>
              <div className="form-group">
                <label className="form-label" htmlFor="tp-city">
                  City
                </label>
                <input id="tp-city" type="text" className="input-field" autoComplete="address-level2" value={profileForm.city} onChange={set("city")} />
              </div>
            </div>

            <div className="form-group">
              <label className="form-label" htmlFor="tp-headline">
                Professional headline
              </label>
              <input
                id="tp-headline"
                type="text"
                className="input-field"
                placeholder="e.g. IIT-JEE Physics Faculty · 8 yrs at Kota coaching"
                value={profileForm.headline}
                onChange={set("headline")}
              />
            </div>

            <div className="form-group">
              <label className="form-label" htmlFor="tp-subjects">
                Subjects you teach
              </label>
              <SubjectPicker value={profileForm.subjects} onChange={(subjects) => setProfileForm({ ...profileForm, subjects })} />
            </div>

            <div className="grid grid-cols-1 gap-x-4 sm:grid-cols-2">
              <div className="form-group">
                <label className="form-label" htmlFor="tp-subject">
                  Primary subject
                </label>
                <select id="tp-subject" className="input-select" style={{ width: "100%" }} value={profileForm.primary_subject} onChange={set("primary_subject")}>
                  <option value="">Select subject</option>
                  {[...new Set([...SUBJECTS, profileForm.primary_subject].filter(Boolean))].map((s) => (
                    <option key={s} value={s}>
                      {s}
                    </option>
                  ))}
                </select>
              </div>
              <div className="form-group">
                <label className="form-label" htmlFor="tp-exp">
                  Teaching experience (years)
                </label>
                <input
                  id="tp-exp"
                  type="number"
                  min="0"
                  max="60"
                  className="input-field"
                  value={profileForm.experience_years}
                  onChange={set("experience_years")}
                />
              </div>
            </div>

            <div className="grid grid-cols-1 gap-x-4 sm:grid-cols-2">
              <div className="form-group">
                <label className="form-label" htmlFor="tp-org">
                  Current / last organization
                </label>
                <input
                  id="tp-org"
                  type="text"
                  className="input-field"
                  placeholder="e.g. Allen Career Institute, Kota"
                  value={profileForm.current_organization}
                  onChange={set("current_organization")}
                />
              </div>
              <div className="form-group">
                <label className="form-label" htmlFor="tp-desig">
                  Current / last designation
                </label>
                <input
                  id="tp-desig"
                  type="text"
                  className="input-field"
                  placeholder="e.g. Senior Physics Faculty"
                  value={profileForm.current_designation}
                  onChange={set("current_designation")}
                />
              </div>
            </div>

            <div className="form-group">
              <label className="form-label" htmlFor="tp-qual">
                Highest qualification
              </label>
              <input id="tp-qual" type="text" className="input-field" placeholder="e.g. M.Sc Physics, IIT Delhi" value={profileForm.qualification} onChange={set("qualification")} />
            </div>

            <div className="form-group">
              <label className="form-label" htmlFor="tp-ctc">
                Expected annual CTC
              </label>
              <input id="tp-ctc" type="text" className="input-field" placeholder="e.g. ₹12 LPA - ₹18 LPA" value={profileForm.expected_ctc} onChange={set("expected_ctc")} />
            </div>

            <div className="form-group">
              <label className="form-label" htmlFor="tp-demo">
                Demo video / whiteboard URL
              </label>
              <input
                id="tp-demo"
                type="url"
                className="input-field"
                placeholder="https://youtube.com/watch?v=..."
                value={profileForm.demo_video_url}
                onChange={set("demo_video_url")}
              />
            </div>

            <div className="form-group">
              <label className="form-label" htmlFor="tp-bio">
                Professional bio
              </label>
              <textarea
                id="tp-bio"
                className="input-field"
                rows={4}
                placeholder="Teaching approach, batch results, achievements"
                value={profileForm.bio}
                onChange={set("bio")}
              />
            </div>

            <button type="submit" className="btn btn-primary" style={{ width: "100%", marginTop: "0.5rem" }} disabled={updateProfile.isPending}>
              {updateProfile.isPending ? "Saving..." : "Save profile changes"}
            </button>
          </form>
        </div>

        {/* Right: Photo, KYC, Resume & Documents */}
        <div style={{ display: "flex", flexDirection: "column", gap: "1.5rem" }}>
          <div className="card">
            <h3 className="card-title" style={{ marginBottom: "1rem" }}>
              KYC & verification status
            </h3>
            <div style={{ display: "flex", alignItems: "center", gap: "1rem", marginBottom: "1.25rem" }}>
              <div
                style={{
                  width: "52px",
                  height: "52px",
                  flexShrink: 0,
                  borderRadius: "50%",
                  background: verified ? "var(--color-brand-light)" : "var(--color-warning-bg)",
                  color: verified ? "var(--color-brand-green)" : "var(--color-warning)",
                  display: "flex",
                  alignItems: "center",
                  justifyContent: "center",
                }}
              >
                <ShieldCheck size={28} />
              </div>
              <div>
                <div style={{ fontWeight: 600 }}>
                  {verified ? "Verified educator" : currentUser?.verification_status === "Rejected" ? "Verification rejected" : "Verification pending"}
                </div>
                <div style={{ fontSize: "0.85rem", color: "var(--text-secondary)" }}>
                  {verified
                    ? "All degrees and background verified by FacultyKart mediators."
                    : currentUser?.verification_notes || "Upload your ID proof and degree certificates. Our team reviews documents within 24-48 hours."}
                </div>
              </div>
            </div>
            <div className="grid grid-cols-1 gap-3 sm:grid-cols-2">
              <UploadButton label="Upload ID proof" accept=".pdf,.jpg,.jpeg,.png,.webp" documentType="KYC" uploadingType={uploadingType} onUpload={handleUpload} />
              <UploadButton
                label="Upload certificate"
                accept=".pdf,.jpg,.jpeg,.png,.webp,.doc,.docx"
                documentType="CERTIFICATE"
                uploadingType={uploadingType}
                onUpload={handleUpload}
              />
            </div>
          </div>

          <div className="card">
            <h3 className="card-title" style={{ marginBottom: "1rem" }}>
              Profile photo
            </h3>
            <div style={{ display: "flex", alignItems: "center", gap: "1rem" }}>
              <div
                style={{
                  width: "64px",
                  height: "64px",
                  flexShrink: 0,
                  borderRadius: "50%",
                  overflow: "hidden",
                  background: "var(--color-brand-light)",
                  color: "var(--color-brand-green)",
                  display: "flex",
                  alignItems: "center",
                  justifyContent: "center",
                  fontWeight: 600,
                  fontSize: "1.4rem",
                }}
              >
                {currentUser?.profile_photo_url ? (
                  <img src={currentUser.profile_photo_url} alt="Your profile" loading="lazy" decoding="async" style={{ width: "100%", height: "100%", objectFit: "cover" }} />
                ) : (
                  initialOf(currentUser?.name, "T")
                )}
              </div>
              <div style={{ flex: 1 }}>
                <UploadButton
                  label={currentUser?.profile_photo_url ? "Change photo" : "Upload photo"}
                  accept=".jpg,.jpeg,.png,.webp"
                  documentType="PHOTO"
                  uploadingType={uploadingType}
                  onUpload={handleUpload}
                  icon={Camera}
                />
                <div style={{ fontSize: "0.75rem", color: "var(--text-muted)", marginTop: "0.25rem" }}>JPG, PNG or WEBP up to 5MB</div>
              </div>
            </div>
          </div>

          <div className="card">
            <h3 className="card-title" style={{ marginBottom: "1rem" }}>
              Resume (PDF)
            </h3>
            <p style={{ fontSize: "0.85rem", color: "var(--text-secondary)", marginBottom: "1.25rem" }}>
              Upload your latest CV with past batch results and coaching affiliations.
            </p>
            {currentUser?.resume_url && (
              <button
                type="button"
                className="btn btn-dark-outline btn-sm"
                style={{ width: "100%", marginBottom: "0.75rem", justifyContent: "center" }}
                onClick={() => openDocument("resume")}
              >
                <FileText size={14} /> View Current Resume{currentUser.resume_name ? ` (${currentUser.resume_name})` : ""}
              </button>
            )}
            <UploadButton
              label={currentUser?.resume_url ? "Upload new resume" : "Upload resume"}
              accept=".pdf,.doc,.docx"
              documentType="RESUME"
              uploadingType={uploadingType}
              onUpload={handleUpload}
            />
          </div>

          <div className="card">
            <h3 className="card-title" style={{ marginBottom: "1rem" }}>
              My documents
            </h3>
            <QueryState query={documentsQuery} loadingLabel="Loading documents..." skeleton="list">
              {documents.length === 0 ? (
                <p style={{ fontSize: "0.88rem", color: "var(--text-secondary)" }}>No documents uploaded yet.</p>
              ) : (
                <ul className="scroll-box" style={{ display: "flex", flexDirection: "column", gap: "0.75rem", listStyle: "none", padding: 0, "--scroll-h": "360px" }}>
                  {documents.map((doc) => (
                    <li
                      key={doc.id}
                      style={{ display: "flex", alignItems: "center", gap: "0.75rem", background: "var(--color-canvas-warm)", padding: "0.75rem 0.75rem", borderRadius: "8px" }}
                    >
                      <FileText size={18} color="var(--color-brand-accent)" style={{ flexShrink: 0 }} />
                      <div style={{ flex: 1, minWidth: 0 }}>
                        <div style={{ fontWeight: 600, fontSize: "0.88rem", overflow: "hidden", textOverflow: "ellipsis", whiteSpace: "nowrap" }}>{doc.name}</div>
                        <div style={{ fontSize: "0.75rem", color: "var(--text-secondary)" }}>
                          {DOC_LABELS[doc.document_type] || doc.document_type} · {doc.file_size} · {formatDate(doc.created_at)}
                        </div>
                      </div>
                      <span className={`badge ${doc.status === "Approved" || doc.status === "Verified" ? "badge-verified" : doc.status === "Rejected" ? "badge-rejected" : "badge-pending"}`}>
                        {doc.status}
                      </span>
                      <button type="button" className="btn-icon" style={{ background: "none", border: "none", cursor: "pointer" }} onClick={() => openDocument(doc)} aria-label={`Open ${doc.name}`}>
                        <ExternalLink size={16} />
                      </button>
                      <button
                        type="button"
                        className="btn-icon"
                        style={{ background: "none", border: "none", cursor: "pointer", color: "var(--color-error)" }}
                        onClick={() => handleDelete(doc)}
                        disabled={deleteDoc.isPending}
                        aria-label={`Delete ${doc.name}`}
                      >
                        <Trash2 size={16} />
                      </button>
                    </li>
                  ))}
                </ul>
              )}
            </QueryState>
          </div>
        </div>
      </div>
    </div>
  );
}
