// Fixed choice lists used by forms and filters (UI vocabulary, not records).

// Every subject a teacher can teach or a vacancy can ask for (dropdowns and forms). "Other" stays last.
export const SUBJECTS = [
  "Accountancy",
  "Advanced Mathematics",
  "Agriculture",
  "Applied Mathematics",
  "Arabic",
  "Art & Craft",
  "Artificial Intelligence",
  "Basic Mathematics",
  "Biology",
  "Biotechnology",
  "Botany",
  "Business Administration",
  "Business Studies",
  "Chemistry",
  "Civics",
  "Coding & Programming",
  "Commerce",
  "Communication Skills",
  "Computer Applications",
  "Computer Science",
  "Cost Accounting",
  "Craft",
  "Dance",
  "Data Analytics",
  "Data Science",
  "Design",
  "Drawing",
  "Drama & Theatre",
  "Economics",
  "Education",
  "Electronics",
  "English",
  "Environmental Education",
  "Environmental Science",
  "Ethics",
  "Fine Arts",
  "Financial Accounting",
  "Financial Literacy",
  "French",
  "General Awareness",
  "General Knowledge",
  "General Science",
  "Geography",
  "German",
  "Gujarati",
  "Health Education",
  "Hindi",
  "History",
  "Home Science",
  "Information Technology",
  "Informatics Practices",
  "Japanese",
  "Kannada",
  "Legal Studies",
  "Life Skills",
  "Malayalam",
  "Marathi",
  "Mathematics",
  "Mental Ability",
  "Mental Mathematics",
  "Moral Science",
  "Music – Instrumental",
  "Music – Vocal",
  "Painting",
  "Philosophy",
  "Physical Education",
  "Physics",
  "Political Science",
  "Psychology",
  "Public Administration",
  "Punjabi",
  "Python Programming",
  "Reasoning",
  "Robotics",
  "Sanskrit",
  "Science",
  "Social Science",
  "Sociology",
  "Spanish",
  "Special Education",
  "Sports",
  "Statistics",
  "Tamil",
  "Telugu",
  "Theatre",
  "Urdu",
  "Value Education",
  "Vedic Mathematics",
  "Web Development",
  "Work Education",
  "Yoga",
  "Zoology",
  "Other",
];

// Short list for the one-tap filter chips; the full list would be a wall of buttons there.
export const POPULAR_SUBJECTS = ["Physics", "Chemistry", "Mathematics", "Biology"];

export const ACADEMIC_LEVELS = [
  { value: "", label: "All levels" },
  { value: "IIT-JEE", label: "IIT-JEE (Main / Advanced)" },
  { value: "NEET", label: "NEET-UG Medical" },
  { value: "Foundation", label: "Foundation / Olympiads (9th-10th)" },
  { value: "K-12", label: "K-12 board / senior secondary" },
];

export const URGENCY_OPTIONS = [
  { value: "Normal", label: "Normal" },
  { value: "High", label: "High" },
  { value: "Urgent", label: "Urgent (immediate joining)" },
];

export const APPLICATION_STATUS_OPTIONS = [
  { value: "APPLIED", label: "Applied" },
  { value: "UNDER_REVIEW", label: "Under review" },
  { value: "SHORTLISTED", label: "Shortlisted" },
  { value: "INTERVIEW", label: "Interview / Demo" },
  { value: "SELECTED", label: "Selected" },
  { value: "REJECTED", label: "Rejected" },
];

export const APPLICATION_STATUS_ORDER = {
  APPLIED: 0,
  UNDER_REVIEW: 1,
  SHORTLISTED: 2,
  INTERVIEW: 3,
  SELECTED: 4,
  REJECTED: 4,
  WITHDRAWN: 4,
};

export const TERMINAL_APPLICATION_STATUSES = ["SELECTED", "REJECTED", "WITHDRAWN"];

export const isTerminalApplicationStatus = (status) =>
  TERMINAL_APPLICATION_STATUSES.includes(status);

export const canTransitionApplicationStatus = (fromStatus, toStatus) => {
  const from = fromStatus || "APPLIED";
  if (from === toStatus) return false;
  if (isTerminalApplicationStatus(from)) return false;
  if (toStatus === "REJECTED") return true;
  const fromRank = APPLICATION_STATUS_ORDER[from];
  const toRank = APPLICATION_STATUS_ORDER[toStatus];
  if (fromRank === undefined || toRank === undefined) return false;
  return toRank > fromRank;
};

export const CONTENT_STREAMS = [
  { id: "TEACHER_UPDATE", slug: "teacher-updates", label: "Teacher updates", icon: "GraduationCap" },
  { id: "INSTITUTE_UPDATE", slug: "institute-updates", label: "Institute recruiter hub", icon: "School" },
  { id: "BLOG", slug: "blog", label: "Educational blog", icon: "Newspaper" },
  { id: "ALL", slug: "all", label: "All topics", icon: "LayoutGrid" },
];

export const STREAM_LABELS = {
  TEACHER_UPDATE: "Teacher Update",
  INSTITUTE_UPDATE: "Institute Update",
  BLOG: "Blog",
};

export const applicationBadgeClass = (status) => {
  if (status === "SELECTED") return "badge-verified";
  if (status === "INTERVIEW") return "badge-gold";
  if (status === "REJECTED" || status === "WITHDRAWN") return "badge-rejected";
  return "badge-role";
};
