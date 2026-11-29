import { config } from "../../config/env.js";

// ---------------------------------------------------------------------------
// Email templates. Table layout + inline styles so they render in Gmail,
// Outlook and Apple Mail. Visual language follows the v3 design system
// (design_handoff_facultykart_v3): zinc neutrals, 1px borders, Geist (with
// system fallbacks), brand green #006241 as the only colour. Every template
// returns { subject, html, text } — the text part is the accessible fallback.
// ---------------------------------------------------------------------------

const BRAND = {
  green: "#006241",
  house: "#052E22",
  canvas: "#FAFAFA",
  muted2: "#F4F4F5",
  border: "#E4E4E7",
  text: "#09090B",
  body: "#3F3F46",
  muted: "#71717A",
  faint: "#A1A1AA",
  tint: "#ECFDF5",
};

const FONT = "'Geist',-apple-system,BlinkMacSystemFont,'Segoe UI',Roboto,Helvetica,Arial,sans-serif";
const MONO = "'Geist Mono',ui-monospace,SFMono-Regular,Menlo,Consolas,monospace";

export const escapeHtml = (value = "") =>
  String(value)
    .replace(/&/g, "&amp;")
    .replace(/</g, "&lt;")
    .replace(/>/g, "&gt;")
    .replace(/"/g, "&quot;")
    .replace(/'/g, "&#39;");

const appUrl = (path = "/") => `${config.clientUrl}${path.startsWith("/") ? path : `/${path}`}`;

const P = `margin:0 0 16px;font-family:${FONT};font-size:15px;line-height:1.6;color:${BRAND.body};`;
const NOTE = `margin:0 0 16px;font-family:${FONT};font-size:13.5px;line-height:1.6;color:${BRAND.muted};`;

/** Plain text → safe HTML paragraphs (blank line = new paragraph, newline = <br>). */
const paragraphs = (text = "") =>
  escapeHtml(text)
    .split(/\n{2,}/)
    .map((p) => `<p style="${P}">${p.replace(/\n/g, "<br>")}</p>`)
    .join("");

const button = (label, url) => `
  <table role="presentation" cellspacing="0" cellpadding="0" border="0" style="margin:8px 0 24px;">
    <tr><td style="border-radius:10px;background:${BRAND.green};">
      <a href="${escapeHtml(url)}" target="_blank" style="display:inline-block;padding:12px 20px;font-family:${FONT};font-size:14.5px;font-weight:500;line-height:1;color:#ffffff;text-decoration:none;border-radius:10px;">${escapeHtml(label)}</a>
    </td></tr>
  </table>`;

const detailsTable = (rows) => {
  const visible = rows.filter(([, v]) => v !== undefined && v !== null && v !== "");
  return `
  <table role="presentation" width="100%" cellspacing="0" cellpadding="0" border="0" style="margin:0 0 24px;background:${BRAND.canvas};border:1px solid ${BRAND.border};border-radius:12px;border-collapse:separate;">
    ${visible
      .map(
        ([k, v], i) => `<tr>
          <td style="padding:12px 16px;font-family:${FONT};font-size:13px;color:${BRAND.muted};width:38%;vertical-align:top;${i < visible.length - 1 ? `border-bottom:1px solid ${BRAND.muted2};` : ""}">${escapeHtml(k)}</td>
          <td style="padding:12px 16px;font-family:${FONT};font-size:14px;color:${BRAND.text};font-weight:500;word-break:break-word;${i < visible.length - 1 ? `border-bottom:1px solid ${BRAND.muted2};` : ""}">${escapeHtml(v)}</td>
        </tr>`
      )
      .join("")}
  </table>`;
};

/**
 * Shared shell. `footerNote` explains why the recipient got the email and how
 * to stop it (required for bulk mail).
 */
const layout = ({ preheader = "", kicker = "", heading, body, footerNote = "" }) => `<!doctype html>
<html lang="en">
<head>
<meta charset="utf-8">
<meta name="viewport" content="width=device-width,initial-scale=1">
<meta name="color-scheme" content="light">
<meta name="supported-color-schemes" content="light">
<title>${escapeHtml(heading)}</title>
<link href="https://fonts.googleapis.com/css2?family=Geist:wght@400;500;600&family=Geist+Mono:wght@400;500&display=swap" rel="stylesheet">
</head>
<body style="margin:0;padding:0;background:${BRAND.canvas};font-family:${FONT};-webkit-font-smoothing:antialiased;">
  <span style="display:none!important;visibility:hidden;opacity:0;height:0;width:0;overflow:hidden;">${escapeHtml(preheader)}</span>
  <table role="presentation" width="100%" cellspacing="0" cellpadding="0" border="0" style="background:${BRAND.canvas};">
    <tr><td align="center" style="padding:32px 12px;">
      <table role="presentation" width="100%" cellspacing="0" cellpadding="0" border="0" style="max-width:560px;background:#ffffff;border:1px solid ${BRAND.border};border-radius:16px;border-collapse:separate;">
        <tr><td style="padding:20px 28px;border-bottom:1px solid ${BRAND.muted2};">
          <a href="${appUrl("/")}" style="text-decoration:none;">
            <table role="presentation" cellspacing="0" cellpadding="0" border="0"><tr>
              <td style="vertical-align:middle;line-height:0;"><img src="${appUrl("/logo.png")}" alt="" width="34" height="24" style="display:block;border:0;outline:none;height:24px;width:34px;"></td>
              <td style="padding-left:9px;font-family:${FONT};font-size:15.5px;font-weight:600;letter-spacing:-0.3px;color:${BRAND.text};">FacultyKart</td>
            </tr></table>
          </a>
        </td></tr>
        <tr><td style="padding:28px 28px 8px;">
          ${kicker ? `<p style="margin:0 0 8px;font-family:${MONO};font-size:12px;color:${BRAND.green};">${escapeHtml(kicker)}</p>` : ""}
          <h1 style="margin:0 0 16px;font-family:${FONT};font-size:22px;line-height:1.25;letter-spacing:-0.5px;color:${BRAND.text};font-weight:600;">${escapeHtml(heading)}</h1>
          ${body}
        </td></tr>
      </table>
      <table role="presentation" width="100%" cellspacing="0" cellpadding="0" border="0" style="max-width:560px;">
        <tr><td style="padding:20px 28px;text-align:center;font-family:${FONT};font-size:12px;line-height:1.6;color:${BRAND.faint};">
          ${footerNote ? `${footerNote}<br>` : ""}
          FacultyKart · Faculty hiring for JEE, NEET and schools<br>
          <a href="${appUrl("/privacy")}" style="color:${BRAND.faint};">Privacy</a> · <a href="${appUrl("/contact")}" style="color:${BRAND.faint};">Contact</a>
        </td></tr>
      </table>
    </td></tr>
  </table>
</body>
</html>`;

const textFooter = (note = "") => `\n\n—\n${note ? `${note}\n` : ""}FacultyKart · ${appUrl("/")}`;

const firstName = (name) => (name ? String(name).trim().split(/\s+/)[0] : "there");

const PURPOSE_COPY = {
  SIGNUP: { title: "Verify your email", action: "finish creating your FacultyKart account" },
  EMAIL_CHANGE: { title: "Confirm your new email", action: "confirm your new email address" },
  LOGIN: { title: "Your sign-in code", action: "sign in to FacultyKart" },
};

// ---------------------------------------------------------------------------
export const templates = {
  otp: ({ code, purpose = "SIGNUP", minutes }) => {
    const copy = PURPOSE_COPY[purpose] || PURPOSE_COPY.SIGNUP;
    const subject = `${code} is your FacultyKart verification code`;
    const html = layout({
      kicker: "Verification",
      preheader: `Use ${code} to ${copy.action}. Expires in ${minutes} minutes.`,
      heading: copy.title,
      body: `
        <p style="${P}">Use this code to ${escapeHtml(copy.action)}:</p>
        <div style="margin:0 0 20px;padding:20px;text-align:center;background:${BRAND.canvas};border:1px solid ${BRAND.border};border-radius:12px;font-family:${MONO};font-size:32px;font-weight:500;letter-spacing:10px;color:${BRAND.text};">${escapeHtml(code)}</div>
        <p style="${NOTE}">The code expires in ${minutes} minutes. If you didn't request it, you can safely ignore this email — nobody can use it without access to your inbox.</p>`,
      footerNote: "You received this because someone entered your address on FacultyKart.",
    });
    const text = `${copy.title}\n\nYour code: ${code}\n\nUse it to ${copy.action}. It expires in ${minutes} minutes. If you didn't request it, ignore this email.${textFooter()}`;
    return { subject, html, text };
  },

  welcome: ({ name, role }) => {
    const isInstitute = role === "institute";
    const path = isInstitute ? "/institute" : "/teacher";
    const subject = `Welcome to FacultyKart, ${firstName(name)}`;
    const steps = isInstitute
      ? ["Complete your institute profile", "Post your first teaching vacancy", "Shortlist applicants and schedule demo lectures"]
      : ["Complete your profile and add a headline", "Upload your resume, ID proof and degree certificates", "Apply to coaching and school vacancies"];
    const html = layout({
      kicker: "Welcome",
      preheader: isInstitute ? "Post your first vacancy and meet verified faculty." : "Get verified and start applying to teaching jobs.",
      heading: `Welcome aboard, ${firstName(name)}`,
      body: `
        ${paragraphs(
          isInstitute
            ? "Your institute account is ready. FacultyKart helps you hire KYC-verified IIT-JEE, NEET and school faculty with demo lectures and a simple applicant pipeline."
            : "Your teacher account is ready. Complete your profile and KYC to get verified and start applying to coaching institutes and schools."
        )}
        <p style="margin:0 0 8px;font-family:${FONT};font-size:14px;font-weight:600;color:${BRAND.text};">Your next steps</p>
        <ol style="margin:0 0 20px;padding-left:20px;font-family:${FONT};font-size:14.5px;line-height:1.8;color:${BRAND.body};">
          ${steps.map((s) => `<li>${escapeHtml(s)}</li>`).join("")}
        </ol>
        ${button("Open my dashboard", appUrl(path))}`,
    });
    const text = `Welcome aboard, ${firstName(name)}\n\nYour ${isInstitute ? "institute" : "teacher"} account is ready.\n\nNext steps:\n${steps.map((s, i) => `${i + 1}. ${s}`).join("\n")}\n\nOpen your dashboard: ${appUrl(path)}${textFooter()}`;
    return { subject, html, text };
  },

  loginAlert: ({ name, time, ip, userAgent }) => {
    const subject = "New sign-in to your FacultyKart account";
    const formattedTime = time || new Date().toLocaleString("en-IN", { timeZone: "Asia/Kolkata" });
    const html = layout({
      kicker: "Security",
      preheader: `A new sign-in was detected on your FacultyKart account.`,
      heading: `New sign-in detected`,
      body: `
        <p style="${P}">Hello ${escapeHtml(firstName(name))},</p>
        <p style="${P}">We noticed a successful login to your FacultyKart account on <strong>${escapeHtml(formattedTime)}</strong>.</p>
        ${detailsTable([
          ["Time", formattedTime],
          ["Device", userAgent ? userAgent.substring(0, 80) : "Web browser"],
          ["IP address", ip || "Not available"],
        ])}
        <p style="${NOTE}">If this was you, no action is needed. If you did not sign in, please change your password immediately.</p>
        ${button("Open my dashboard", appUrl("/"))}`,
      footerNote: "You received this security notice because your account was accessed.",
    });
    const text = `Hello ${firstName(name)},\n\nA successful login to your FacultyKart account was detected at ${formattedTime}.\n\nIf this was not you, please secure your account immediately.\n\n${textFooter()}`;
    return { subject, html, text };
  },

  subscribeConfirm: ({ name, unsubscribeUrl }) => {
    const subject = "You're subscribed to FacultyKart updates";
    const html = layout({
      preheader: "Hiring trends, teaching jobs and career guides — straight to your inbox.",
      heading: `Thanks for subscribing${name ? `, ${firstName(name)}` : ""}`,
      body: `
        ${paragraphs("You'll receive occasional updates on new teaching vacancies, faculty salary trends, JEE/NEET hiring insights and career guides from our editorial team. No spam — and you can leave any time.")}
        ${button("Read the latest articles", appUrl("/content-hub"))}`,
      footerNote: `Don't want these emails? <a href="${escapeHtml(unsubscribeUrl)}" style="color:${BRAND.muted};">Unsubscribe in one click</a>.`,
    });
    const text = `Thanks for subscribing.\n\nYou'll receive occasional updates on teaching vacancies, salary trends and career guides.\n\nLatest articles: ${appUrl("/content-hub")}${textFooter(`Unsubscribe: ${unsubscribeUrl}`)}`;
    return { subject, html, text };
  },

  jobAlert: ({ name, vacancy }) => {
    const url = appUrl(`/careers/${vacancy.id}`);
    const subject = `New ${vacancy.subject} vacancy: ${vacancy.title} (${vacancy.city})`;
    const html = layout({
      kicker: "Job alert",
      preheader: `${vacancy.institute_name} is hiring in ${vacancy.city}. Salary ${vacancy.salary_range}.`,
      heading: "A new vacancy matches your profile",
      body: `
        ${paragraphs(`Hi ${firstName(name)}, ${vacancy.institute_name} just posted a role that matches your subject.`)}
        <p style="margin:0 0 12px;font-family:${FONT};font-size:17px;font-weight:600;letter-spacing:-0.2px;color:${BRAND.text};">${escapeHtml(vacancy.title)}</p>
        ${detailsTable([
          ["Institute", vacancy.institute_name],
          ["Subject", vacancy.subject],
          ["City", vacancy.city],
          ["Salary", vacancy.salary_range],
          ["Experience", vacancy.min_experience],
          ["Urgency", vacancy.urgency !== "Normal" ? vacancy.urgency : ""],
        ])}
        ${button("View & apply", url)}`,
      footerNote: `You're getting job alerts because they're on in your settings. <a href="${appUrl("/teacher/settings")}" style="color:${BRAND.muted};">Turn off job alerts</a>.`,
    });
    const text = `New vacancy matching your profile\n\n${vacancy.title}\n${vacancy.institute_name} · ${vacancy.city}\nSalary: ${vacancy.salary_range}\n\nView & apply: ${url}${textFooter(`Turn off job alerts: ${appUrl("/teacher/settings")}`)}`;
    return { subject, html, text };
  },

  applicationReceived: ({ instituteName, teacherName, vacancyTitle }) => {
    const url = appUrl("/institute/applicants");
    const subject = `New application: ${teacherName} for ${vacancyTitle}`;
    const html = layout({
      kicker: "New applicant",
      preheader: `${teacherName} applied for ${vacancyTitle}.`,
      heading: "You have a new applicant",
      body: `
        ${paragraphs(`Hi ${instituteName || "there"}, ${teacherName} has applied for “${vacancyTitle}”. Review the profile, update the status or schedule a demo lecture from your ATS.`)}
        ${button("Review applicant", url)}`,
      footerNote: `Manage email notifications in your <a href="${appUrl("/institute/profile")}" style="color:${BRAND.muted};">institute settings</a>.`,
    });
    const text = `New applicant\n\n${teacherName} applied for "${vacancyTitle}".\n\nReview: ${url}${textFooter()}`;
    return { subject, html, text };
  },

  applicationStatus: ({ name, vacancyTitle, instituteName, statusLabel }) => {
    const url = appUrl("/teacher/applications");
    const subject = `Application update: ${statusLabel} — ${vacancyTitle}`;
    const good = ["Shortlisted", "Interview / Demo", "Selected"].includes(statusLabel);
    const html = layout({
      kicker: "Application update",
      preheader: `${instituteName} updated your application to ${statusLabel}.`,
      heading: good ? `You're ${statusLabel.toLowerCase()} for ${vacancyTitle}` : "Your application status changed",
      body: `
        ${paragraphs(`Hi ${firstName(name)}, ${instituteName} updated your application for “${vacancyTitle}”.`)}
        ${detailsTable([
          ["Vacancy", vacancyTitle],
          ["Institute", instituteName],
          ["New status", statusLabel],
        ])}
        ${button("Track my applications", url)}`,
      footerNote: `Turn application emails on or off in <a href="${appUrl("/teacher/settings")}" style="color:${BRAND.muted};">settings</a>.`,
    });
    const text = `Application update\n\n${vacancyTitle} at ${instituteName}\nNew status: ${statusLabel}\n\nTrack: ${url}${textFooter()}`;
    return { subject, html, text };
  },

  interviewScheduled: ({ name, instituteName, vacancyTitle, when, topic, meetingLink, notes }) => {
    const url = appUrl("/teacher/interviews");
    const subject = `Demo lecture scheduled: ${when} — ${instituteName}`;
    const html = layout({
      kicker: "Demo lecture",
      preheader: `${instituteName} scheduled your demo lecture for ${when}.`,
      heading: "Your demo lecture is scheduled",
      body: `
        ${paragraphs(`Hi ${firstName(name)}, ${instituteName} would like to see you teach. Here are the details:`)}
        ${detailsTable([
          ["Vacancy", vacancyTitle],
          ["When", when],
          ["Topic", topic],
          ["Meeting link", meetingLink],
          ["Instructions", notes],
        ])}
        ${meetingLink ? button("Join the demo", meetingLink) : button("View demo details", url)}
        <p style="${NOTE}">Tip: keep a whiteboard (or digital pen) ready and prepare 1–2 solved problems.</p>`,
    });
    const text = `Demo lecture scheduled\n\nInstitute: ${instituteName}\nVacancy: ${vacancyTitle}\nWhen: ${when}\nTopic: ${topic}${meetingLink ? `\nLink: ${meetingLink}` : ""}${notes ? `\nInstructions: ${notes}` : ""}\n\nDetails: ${url}${textFooter()}`;
    return { subject, html, text };
  },

  verificationDecision: ({ name, approved, reason, role }) => {
    const url = appUrl(role === "institute" ? "/institute/profile" : "/teacher/profile");
    const subject = approved ? "Your FacultyKart profile is verified" : "Action needed: verification update";
    const html = layout({
      kicker: "Verification",
      preheader: approved ? "You now have the Verified badge." : "Please review the note and update your documents.",
      heading: approved ? "Your profile is verified" : "We couldn't verify your profile yet",
      body: `
        ${paragraphs(
          approved
            ? `Congratulations ${firstName(name)} — our team has verified your credentials. Your profile now shows the Verified badge, which institutes trust most.`
            : `Hi ${firstName(name)}, our team reviewed your submission but couldn't approve it yet.${reason ? `\n\nReviewer note: ${reason}` : ""}\n\nPlease update your documents and we'll review them again within 24–48 hours.`
        )}
        ${button(approved ? "View my profile" : "Update documents", url)}`,
    });
    const text = `${approved ? "Your profile is verified" : "Verification update"}\n\n${approved ? "Your profile now shows the Verified badge." : `We couldn't approve your submission yet.${reason ? ` Reviewer note: ${reason}` : ""}`}\n\n${url}${textFooter()}`;
    return { subject, html, text };
  },

  paymentReceipt: ({ name, amount, purpose, paymentId, orderId, method, date }) => {
    const url = appUrl("/institute/unlocked");
    const subject = `Payment receipt · ₹${amount} · ${purpose}`;
    const html = layout({
      kicker: "Receipt",
      preheader: `We received ₹${amount}. Your contact unlock is active.`,
      heading: "Payment received — thank you",
      body: `
        ${paragraphs(`Hi ${name || "there"}, your payment was successful and the teacher's contact details and resume are now unlocked.`)}
        ${detailsTable([
          ["Amount", `₹${amount}`],
          ["For", purpose],
          ["Payment ID", paymentId],
          ["Order ID", orderId],
          ["Method", method],
          ["Date", date],
        ])}
        ${button("View unlocked contacts", url)}
        <p style="${NOTE}">Keep this email as your receipt. Payments are processed securely by Razorpay.</p>`,
    });
    const text = `Payment received\n\nAmount: ₹${amount}\nFor: ${purpose}\nPayment ID: ${paymentId}\nOrder ID: ${orderId}\nDate: ${date}\n\nUnlocked contacts: ${url}${textFooter()}`;
    return { subject, html, text };
  },

  matchRecommendation: ({ name, message, path }) => {
    const url = appUrl(path || "/");
    const subject = "FacultyKart has a recommendation for you";
    const html = layout({
      preheader: message,
      heading: "A hand-picked recommendation",
      body: `${paragraphs(`Hi ${firstName(name)},\n\n${message}`)}${button("Take a look", url)}`,
    });
    const text = `A recommendation for you\n\n${message}\n\n${url}${textFooter()}`;
    return { subject, html, text };
  },

  passwordChanged: ({ name }) => {
    const subject = "Your FacultyKart password was changed";
    const html = layout({
      kicker: "Security",
      preheader: "If this wasn't you, reset your password now.",
      heading: "Password changed",
      body: `
        ${paragraphs(`Hi ${firstName(name)}, the password for your FacultyKart account was just changed.\n\nIf you made this change, no action is needed. If you didn't, reset your password immediately and contact support.`)}
        ${button("Reset password", appUrl("/auth?mode=forgot"))}`,
      footerNote: "This is a security notification and can't be turned off.",
    });
    const text = `Password changed\n\nIf this wasn't you, reset your password: ${appUrl("/auth?mode=forgot")}${textFooter()}`;
    return { subject, html, text };
  },

  inquiryAck: ({ name }) => {
    const subject = "We received your message — FacultyKart";
    const html = layout({
      preheader: "Our team will reply within 4 business hours.",
      heading: `Thanks, ${firstName(name)} — we're on it`,
      body: `${paragraphs("We've received your message. A member of our team will get back to you within 4 business hours (Mon–Sat, 9 AM–7 PM IST).")}${button("Browse teaching vacancies", appUrl("/careers"))}`,
    });
    const text = `Thanks — we received your message and will reply within 4 business hours.${textFooter()}`;
    return { subject, html, text };
  },

  inquiryAdmin: ({ name, email, role, message }) => {
    const subject = `New contact inquiry from ${name}`;
    const html = layout({
      heading: "New contact inquiry",
      body: `${detailsTable([
        ["Name", name],
        ["Email", email],
        ["Role", role],
      ])}${paragraphs(message)}${button("Open admin governance", appUrl("/admin/governance"))}`,
    });
    const text = `New contact inquiry\n\nName: ${name}\nEmail: ${email}\nRole: ${role || "-"}\n\n${message}${textFooter()}`;
    return { subject, html, text };
  },

  broadcast: ({ name, subject, message, ctaLabel, ctaUrl, unsubscribeUrl, preferencesUrl }) => {
    const optOut = unsubscribeUrl
      ? `You're receiving this as a FacultyKart subscriber. <a href="${escapeHtml(unsubscribeUrl)}" style="color:${BRAND.muted};">Unsubscribe</a>.`
      : preferencesUrl
        ? `You're receiving this as a FacultyKart member. <a href="${escapeHtml(preferencesUrl)}" style="color:${BRAND.muted};">Email preferences</a>.`
        : "";
    const html = layout({
      preheader: String(message).slice(0, 120),
      heading: subject,
      body: `${paragraphs(`Hi ${firstName(name)},\n\n${message}`)}${ctaLabel && ctaUrl ? button(ctaLabel, ctaUrl) : ""}`,
      footerNote: optOut,
    });
    const text = `${subject}\n\nHi ${firstName(name)},\n\n${message}${ctaLabel && ctaUrl ? `\n\n${ctaLabel}: ${ctaUrl}` : ""}${textFooter(
      unsubscribeUrl ? `Unsubscribe: ${unsubscribeUrl}` : preferencesUrl ? `Email preferences: ${preferencesUrl}` : ""
    )}`;
    return { subject, html, text };
  },
};

export const TEMPLATE_NAMES = Object.keys(templates);
export { appUrl };
