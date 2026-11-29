import { useEffect, useState } from "react";
import { Link, useNavigate } from "react-router";
import { Check, Upload } from "lucide-react";
import { useAuth } from "@/features/auth/hooks/useAuth";
import { useUpdateTeacherProfile, useUploadDocument } from "@/features/teacher/hooks/useTeacher";
import { useUpdateInstituteProfile } from "@/features/institute/hooks/useInstitute";
import { useCreateVacancy } from "@/features/vacancies/hooks/useVacancies";
import { BrandMark } from "@/shared/components/layout/Navbar";
import { useDocumentTitle } from "@/shared/hooks/useDocumentTitle";
import { notify } from "@/shared/utils/notify";
import { SIGNUP_SUBJECTS, SUBJECTS } from "@/shared/constants/options";

const MAX_BYTES = 10 * 1024 * 1024;
const csv = (v) => (Array.isArray(v) ? v.join(", ") : v || "");
const list = (v) => String(v || "").split(",").map((s) => s.trim()).filter(Boolean);

// Field: [key, label, type, options|placeholder, { span, required, hint, doc }]
const TEACHER_STEPS = [
  {
    kicker: "Step 1 · About you",
    title: "Personal details",
    desc: "Institutes see your name, city and photo on your faculty card.",
    fields: [
      ["name", "Full name", "text", "", { required: true }],
      ["city", "City", "text", "Kota"],
      ["gender", "Gender", "select", ["", "Female", "Male", "Other", "Prefer not to say"]],
      ["dob", "Date of birth", "date"],
      ["photo", "Profile photo", "upload", "Upload a photo", { span: true, hint: "JPG or PNG, up to 10 MB", doc: "PHOTO", accept: "image/*" }],
    ],
  },
  {
    kicker: "Step 2 · Teaching",
    title: "Teaching profile",
    desc: "Pick the exam tracks and subjects you teach so the right vacancies find you.",
    fields: [
      ["exam_categories", "Tracks", "chips", ["IIT-JEE", "NEET", "Foundation", "K-12"], { span: true }],
      ["subjects", "Subjects", "chips", SIGNUP_SUBJECTS.map((s) => s.value), { span: true }],
      ["experience_years", "Teaching experience (years)", "number", "5"],
      ["qualification", "Highest qualification", "text", "M.Sc. Physics"],
    ],
  },
  {
    kicker: "Step 3 · Verification",
    title: "KYC & demo lecture",
    desc: "A government ID gets you verified. A demo lecture link puts you first in institute searches.",
    fields: [
      ["kyc", "Government ID", "upload", "Upload Aadhaar, PAN or passport", { span: true, hint: "PDF or image, up to 10 MB", doc: "KYC", accept: "image/*,.pdf" }],
      ["demo_video_url", "Demo lecture link", "url", "YouTube or Google Drive URL", { span: true, hint: "Optional · a 10–20 minute whiteboard session works best" }],
    ],
  },
  {
    kicker: "Step 4 · Preferences",
    title: "Where and how you want to teach",
    desc: "We use these to match you with vacancies and job alerts.",
    fields: [
      ["preferred_cities", "Preferred cities", "text", "Kota, Jaipur, Delhi NCR", { span: true, hint: "Separate cities with commas" }],
      ["employment_types", "Employment type", "select", ["Full Time", "Part Time", "Contract", "Online"]],
      ["expected_ctc", "Expected salary", "text", "₹ 18–24 LPA"],
    ],
  },
];

const INSTITUTE_STEPS = [
  {
    kicker: "Step 1 · Institute",
    title: "Institute details",
    desc: "This is how teachers will see your institute on vacancies.",
    fields: [
      ["institute_name", "Institute name", "text", "", { required: true, span: true }],
      ["institute_type", "Type", "select", ["", "Coaching institute", "School", "College", "Online academy"]],
      ["city", "City", "text", "Kota", { required: true }],
      ["website", "Website", "url", "https://", { span: true }],
    ],
  },
  {
    kicker: "Step 2 · Verification",
    title: "Verification",
    desc: "Verified institutes get a badge on every vacancy and can unlock teacher contacts.",
    fields: [
      ["registration_number", "GSTIN or registration no.", "text", "", { custom: true }],
      ["contact_person", "Authorised contact", "text", "Full name", { required: true }],
      ["designation", "Designation", "text", "Academic head"],
      ["phone", "Contact phone", "tel", "+91"],
    ],
  },
  {
    kicker: "Step 3 · First vacancy",
    title: "Post your first vacancy",
    desc: "Optional. Leave the title empty to skip and post later from your dashboard.",
    fields: [
      ["v_title", "Role title", "text", "Senior Physics Faculty", { span: true }],
      ["v_level", "Track", "select", ["IIT-JEE", "NEET", "Foundation", "K-12"]],
      ["v_subject", "Subject", "select", SUBJECTS],
      ["v_experience", "Experience", "text", "3+ years"],
      ["v_salary", "Salary range", "text", "₹ 12–18 LPA"],
    ],
  },
];

const teacherForm = (u) => ({
  name: u?.name || "",
  city: u?.city || "",
  gender: u?.gender || "",
  dob: u?.dob || "",
  exam_categories: u?.exam_categories || [],
  subjects: u?.subjects || [],
  experience_years: u?.experience_years ?? "",
  qualification: u?.qualification || "",
  demo_video_url: u?.demo_video_url || "",
  preferred_cities: csv(u?.preferred_cities),
  employment_types: u?.employment_types?.[0] || "Full Time",
  expected_ctc: u?.expected_ctc || "",
});

const instituteForm = (u) => ({
  institute_name: u?.institute_name || u?.name || "",
  institute_type: u?.institute_type || "",
  city: u?.city || "",
  website: u?.website || "",
  registration_number: u?.custom_fields?.registration_number || "",
  contact_person: u?.contact_person || "",
  designation: u?.designation || "",
  phone: u?.phone || "",
  v_title: "",
  v_level: "IIT-JEE",
  v_subject: SUBJECTS[0],
  v_experience: "",
  v_salary: "",
});

export default function OnboardingPage() {
  const { currentUser, role } = useAuth();
  const isTeacher = role === "teacher";
  const steps = isTeacher ? TEACHER_STEPS : INSTITUTE_STEPS;
  useDocumentTitle(`${isTeacher ? "Teacher" : "Institute"} setup`);
  const navigate = useNavigate();
  const [i, setI] = useState(0);
  const [form, setForm] = useState(() => (isTeacher ? teacherForm(currentUser) : instituteForm(currentUser)));
  const [uploaded, setUploaded] = useState({});
  const updateTeacher = useUpdateTeacherProfile();
  const updateInstitute = useUpdateInstituteProfile();
  const upload = useUploadDocument();
  const createVacancy = useCreateVacancy();

  useEffect(() => {
    if (currentUser) setForm(isTeacher ? teacherForm(currentUser) : instituteForm(currentUser));
  }, [currentUser?.id]); // eslint-disable-line react-hooks/exhaustive-deps

  const cur = steps[i];
  const last = i === steps.length - 1;
  const busy = updateTeacher.isPending || updateInstitute.isPending || createVacancy.isPending;
  const set = (key, value) => setForm((f) => ({ ...f, [key]: value }));
  const toggleChip = (key, value) => set(key, form[key].includes(value) ? form[key].filter((v) => v !== value) : [...form[key], value]);

  const handleUpload = (file, doc, key) => {
    if (file.size > MAX_BYTES) return notify.error("File is larger than 10 MB");
    upload.mutate(
      { file, documentType: doc },
      {
        onSuccess: () => {
          setUploaded((u) => ({ ...u, [key]: file.name }));
          notify.success(doc === "PHOTO" ? "Photo uploaded" : "Document uploaded for review");
        },
        onError: (error) => notify.apiError(error, "Upload failed"),
      }
    );
  };

  const stepPayload = () => {
    const keys = cur.fields.filter(([, , type]) => type !== "upload").map(([k]) => k);
    if (isTeacher) {
      const p = Object.fromEntries(keys.map((k) => [k, form[k]]));
      if ("experience_years" in p) p.experience_years = p.experience_years === "" ? undefined : Number(p.experience_years);
      if ("preferred_cities" in p) p.preferred_cities = list(p.preferred_cities);
      if ("employment_types" in p) p.employment_types = [p.employment_types];
      if ("subjects" in p && p.subjects.length) p.primary_subject = currentUser?.primary_subject || p.subjects[0];
      if ("dob" in p && !p.dob) delete p.dob;
      return p;
    }
    const p = Object.fromEntries(keys.filter((k) => !k.startsWith("v_") && k !== "registration_number").map((k) => [k, String(form[k] || "").trim()]));
    if (keys.includes("registration_number")) p.custom_fields = { ...(currentUser?.custom_fields || {}), registration_number: form.registration_number.trim() };
    return p;
  };

  const next = async (e) => {
    e.preventDefault();
    try {
      if (!isTeacher && cur.fields.some(([k]) => k === "v_title")) {
        if (form.v_title.trim()) {
          if (!form.v_salary.trim()) return notify.error("Add a salary range or clear the title to skip");
          await createVacancy.mutateAsync({
            title: form.v_title.trim(),
            subject: form.v_subject,
            classes: [form.v_level],
            board: form.v_level,
            min_experience: form.v_experience.trim() || undefined,
            salary_range: form.v_salary.trim(),
            city: form.city.trim(),
          });
          notify.success("Vacancy posted");
        }
      } else {
        const payload = stepPayload();
        if (Object.keys(payload).length) await (isTeacher ? updateTeacher : updateInstitute).mutateAsync(payload);
      }
    } catch (error) {
      return notify.apiError(error, "Could not save this step");
    }
    if (last) {
      notify.success(isTeacher ? "Profile submitted for verification" : "Institute set up");
      navigate(isTeacher ? "/teacher" : "/institute", { replace: true });
    } else {
      setI(i + 1);
      window.scrollTo({ top: 0, behavior: "smooth" });
    }
  };

  const renderField = ([key, label, type, opts, extra = {}]) => (
    <div key={key} className={extra.span ? "wide" : undefined} style={{ display: "flex", flexDirection: "column", gap: 6, minWidth: 0 }}>
      <label className="form-label" htmlFor={`ob-${key}`}>
        {label} {!extra.required && type !== "upload" && type !== "chips" && <span className="optional">optional</span>}
      </label>
      {type === "select" ? (
        <select id={`ob-${key}`} className="input-select" value={form[key]} onChange={(e) => set(key, e.target.value)}>
          {opts.map((o) => <option key={o} value={o}>{o || "Select"}</option>)}
        </select>
      ) : type === "chips" ? (
        <div style={{ display: "flex", flexWrap: "wrap", gap: 6 }} role="group" aria-label={label}>
          {opts.map((o) => {
            const on = form[key].includes(o);
            return (
              <button key={o} type="button" className="chip chip-select" style={{ height: 36 }} aria-pressed={on} onClick={() => toggleChip(key, o)}>
                {on && <Check size={13} aria-hidden="true" />} {o}
              </button>
            );
          })}
        </div>
      ) : type === "upload" ? (
        <label className="upload-box" style={{ background: "#FAFAFA", padding: 22, cursor: upload.isPending ? "wait" : "pointer" }}>
          <span className="upload-tile" style={{ background: "#fff", border: "1px solid var(--border-color)" }}>
            {uploaded[key] ? <Check size={16} color="var(--color-brand-green)" /> : <Upload size={16} />}
          </span>
          <span style={{ display: "flex", flexDirection: "column", gap: 2, minWidth: 0 }}>
            <span style={{ fontSize: 14, fontWeight: 500, overflow: "hidden", textOverflow: "ellipsis" }}>
              {upload.isPending && upload.variables?.documentType === extra.doc ? "Uploading…" : uploaded[key] || opts}
            </span>
            <span style={{ fontSize: 12.5, color: "var(--text-muted)" }}>{extra.hint}</span>
          </span>
          <input
            id={`ob-${key}`}
            type="file"
            accept={extra.accept}
            style={{ display: "none" }}
            disabled={upload.isPending}
            onChange={(e) => {
              const file = e.target.files?.[0];
              e.target.value = "";
              if (file) handleUpload(file, extra.doc, key);
            }}
          />
        </label>
      ) : (
        <input
          id={`ob-${key}`}
          type={type}
          className="input-field"
          placeholder={opts}
          required={extra.required}
          min={type === "number" ? 0 : undefined}
          max={type === "number" ? 50 : undefined}
          value={form[key]}
          onChange={(e) => set(key, e.target.value)}
        />
      )}
      {extra.hint && type !== "upload" && <span className="form-hint">{extra.hint}</span>}
    </div>
  );

  return (
    <div style={{ background: "#FAFAFA", minHeight: "100vh", display: "flex", flexDirection: "column" }}>
      <header style={{ background: "#fff", borderBottom: "1px solid var(--border-color)" }}>
        <div style={{ maxWidth: 1040, margin: "0 auto", padding: "0 20px", height: 60, display: "flex", alignItems: "center", justifyContent: "space-between", gap: 16 }}>
          <BrandMark />
          <span style={{ fontSize: 13, color: "var(--text-muted)", display: "flex", alignItems: "center", gap: 8 }}>
            <span style={{ fontWeight: 500, color: "var(--text-primary)" }}>{isTeacher ? "Teacher" : "Institute"} setup</span>
            <span className="mono">{i + 1}/{steps.length}</span>
          </span>
        </div>
        <div style={{ height: 2, background: "#F4F4F5" }}>
          <div style={{ height: 2, background: "var(--color-brand-green)", width: `${((i + 1) / steps.length) * 100}%`, transition: "width .35s ease" }} />
        </div>
      </header>

      <div style={{ flex: 1, maxWidth: 1040, width: "100%", margin: "0 auto", padding: "clamp(24px,5vw,56px) 20px 96px", display: "flex", gap: 40, alignItems: "flex-start" }}>
        <ol className="step-list max-[899px]:!hidden" style={{ listStyle: "none", width: 220, flexShrink: 0, position: "sticky", top: 32 }}>
          {steps.map((s, idx) => (
            <li key={s.title}>
              <button type="button" className="step-item" style={{ width: "100%", padding: "10px 12px" }} aria-current={idx === i ? "step" : undefined} data-done={idx < i} onClick={() => idx < i && setI(idx)}>
                <span className="step-num">{idx < i ? <Check size={12} strokeWidth={3} /> : idx + 1}</span>
                {s.title}
              </button>
            </li>
          ))}
        </ol>

        <form onSubmit={next} className="float-card" style={{ flex: 1, minWidth: 0, maxWidth: 640, borderRadius: 18, display: "flex", flexDirection: "column" }}>
          <div style={{ padding: "24px 24px 0", display: "flex", flexDirection: "column", gap: 6 }}>
            <span className="kicker">{cur.kicker}</span>
            <h1 style={{ fontSize: "clamp(22px,3vw,28px)", letterSpacing: "-0.03em", lineHeight: 1.15 }}>{cur.title}</h1>
            <p style={{ fontSize: 14.5, lineHeight: 1.6, color: "var(--text-muted)" }}>{cur.desc}</p>
          </div>
          <div style={{ padding: 24, display: "grid", gridTemplateColumns: "repeat(auto-fit, minmax(min(100%, 240px), 1fr))", gap: 16 }}>
            {cur.fields.map(renderField)}
          </div>
          <div style={{ display: "flex", justifyContent: "space-between", alignItems: "center", gap: 12, padding: "14px 24px", borderTop: "1px solid #F4F4F5", background: "#FAFAFA", borderRadius: "0 0 18px 18px" }}>
            {i === 0 ? (
              <Link to={isTeacher ? "/teacher" : "/institute"} className="btn btn-outline">Skip for now</Link>
            ) : (
              <button type="button" className="btn btn-outline" onClick={() => setI(i - 1)}>Back</button>
            )}
            <button type="submit" className="btn btn-black" disabled={busy}>
              {busy ? "Saving…" : last ? (isTeacher ? "Submit for verification" : "Go to dashboard") : "Continue"}
            </button>
          </div>
        </form>
      </div>
    </div>
  );
}
