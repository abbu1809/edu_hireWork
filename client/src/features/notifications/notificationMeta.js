import { Bell, Handshake, IndianRupee, Info, Megaphone, Send, ShieldCheck, Video } from "lucide-react";

// Per-type icon + tint. Unknown types fall back to INFO.
export const NOTIFICATION_TYPES = {
  APPLICATION: { label: "Applications", icon: Send, bg: "#EFF6FF", ink: "#1D4ED8" },
  INTERVIEW: { label: "Demos", icon: Video, bg: "#FFFBEB", ink: "#B45309" },
  KYC: { label: "Verification", icon: ShieldCheck, bg: "#ECFDF5", ink: "#047857" },
  PAYMENT: { label: "Payments", icon: IndianRupee, bg: "#F0FDF4", ink: "#15803D" },
  MATCH: { label: "Matches", icon: Handshake, bg: "#F5F3FF", ink: "#6D28D9" },
  SYSTEM: { label: "Announcements", icon: Megaphone, bg: "#F4F4F5", ink: "#3F3F46" },
  INFO: { label: "Updates", icon: Info, bg: "#F4F4F5", ink: "#3F3F46" },
};

export const metaFor = (type) => NOTIFICATION_TYPES[type] || NOTIFICATION_TYPES.INFO;
export const FallbackIcon = Bell;

// Older notifications were saved with emoji in their text; show them clean.
const EMOJI_RE = /[\u{1F000}-\u{1FAFF}\u{2600}-\u{27BF}\u{2B00}-\u{2BFF}\u{FE0F}\u{200D}]/gu;
export const cleanText = (text = "") => String(text).replace(EMOJI_RE, "").replace(/\s{2,}/g, " ").replace(/!+$/, "").trim();

const startOfDay = (d) => new Date(d.getFullYear(), d.getMonth(), d.getDate()).getTime();

/** Buckets notifications into Today / Yesterday / This week / Older (input order kept). */
export const groupByDay = (items) => {
  const today = startOfDay(new Date());
  const day = 86400000;
  const groups = [
    ["Today", (t) => t >= today],
    ["Yesterday", (t) => t >= today - day && t < today],
    ["This week", (t) => t >= today - 7 * day && t < today - day],
    ["Older", () => true],
  ].map(([label, test]) => ({ label, test, items: [] }));
  items.forEach((n) => {
    const t = startOfDay(new Date(n.created_at || Date.now()));
    groups.find((g) => g.test(t)).items.push(n);
  });
  return groups.filter((g) => g.items.length);
};

/** "12:40" for today, else "3 Dec". */
export const shortTime = (value) => {
  if (!value) return "";
  const d = new Date(value);
  if (Number.isNaN(d.getTime())) return "";
  return startOfDay(d) === startOfDay(new Date())
    ? d.toLocaleTimeString("en-IN", { hour: "numeric", minute: "2-digit" })
    : d.toLocaleDateString("en-IN", { day: "numeric", month: "short" });
};

/** Lets any page open the notification drawer that the shell owns. */
export const openNotifications = () => window.dispatchEvent(new Event("fk:open-notifications"));
