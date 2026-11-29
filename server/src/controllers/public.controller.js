import { asyncHandler } from "../utils/asyncHandler.js";
import { ApiError } from "../utils/ApiError.js";
import { isValidEmail } from "../utils/normalize.js";
import { anonDb, serviceDb } from "../config/supabase.js";
import { TeacherModel } from "../models/teacher.model.js";
import { InstituteModel } from "../models/institute.model.js";
import { VacancyModel } from "../models/vacancy.model.js";
import { SettingModel, PaymentLinkModel, FormFieldModel, InquiryModel } from "../models/cms.model.js";
import { config } from "../config/env.js";
import { EmailService } from "../services/email/email.service.js";
import { cache } from "../utils/cache.js";

const setPublicCache = (res, seconds = 15) => {
  res.set("Cache-Control", `public, max-age=${seconds}, stale-while-revalidate=${seconds * 2}`);
};


// Public pages for the sitemap; detail pages are added from the database.
const SITEMAP_STATIC = [
  ["/", "daily", "1.0"],
  ["/careers", "daily", "0.9"],
  ["/faculty", "daily", "0.9"],
  ["/institutes", "weekly", "0.7"],
  ["/content-hub", "daily", "0.8"],
  ["/blog", "weekly", "0.7"],
  ["/teacher-updates", "weekly", "0.6"],
  ["/institute-updates", "weekly", "0.6"],
  ["/about", "monthly", "0.5"],
  ["/contact", "monthly", "0.5"],
  ["/privacy", "yearly", "0.2"],
  ["/terms", "yearly", "0.2"],
  ["/disclaimer", "yearly", "0.2"],
];
const xmlEscape = (v) => String(v).replace(/[<>&'"]/g, (c) => ({ "<": "&lt;", ">": "&gt;", "&": "&amp;", "'": "&apos;", '"': "&quot;" })[c]);
// Must match the client's canonical host (VITE_SITE_URL).
const siteUrl = () => (process.env.SITE_URL || "https://facultykart.in").replace(/\/$/, "");
const day = (d) => (d ? new Date(d).toISOString().slice(0, 10) : null);

export const buildSitemap = (base, { vacancies = [], teachers = [], posts = [] } = {}) => {
  const urls = [
    ...SITEMAP_STATIC.map(([path, freq, priority]) => ({ loc: `${base}${path}`, freq, priority })),
    ...vacancies.map((v) => ({ loc: `${base}/careers/${encodeURIComponent(v.id)}`, lastmod: day(v.updated_at || v.created_at), freq: "daily", priority: "0.8" })),
    ...teachers.map((t) => ({ loc: `${base}/faculty/${encodeURIComponent(t.id)}`, lastmod: day(t.updated_at || t.created_at), freq: "weekly", priority: "0.6" })),
    ...posts.map((p) => ({ loc: `${base}/blog/${encodeURIComponent(p.slug)}`, lastmod: day(p.updated_at || p.created_at), freq: "monthly", priority: "0.6" })),
  ];
  const body = urls
    .map((u) => `  <url><loc>${xmlEscape(u.loc)}</loc>${u.lastmod ? `<lastmod>${u.lastmod}</lastmod>` : ""}<changefreq>${u.freq}</changefreq><priority>${u.priority}</priority></url>`)
    .join("\n");
  return `<?xml version="1.0" encoding="UTF-8"?>\n<urlset xmlns="http://www.sitemaps.org/schemas/sitemap/0.9">\n${body}\n</urlset>\n`;
};

const rowsOrEmpty = async (query) => {
  const { data, error } = await query;
  if (error) console.warn("[sitemap]", error.message);
  return data || [];
};

export const PublicController = {
  /** XML sitemap: static public pages plus live jobs, public faculty profiles and published articles (cached 1h). */
  sitemap: asyncHandler(async (req, res) => {
    // shortcut: one file holds up to 50,000 URLs; split into a sitemap index past that.
    const xml = await cache.remember("public:sitemap", 60 * 60 * 1000, async () => {
      const [vacancies, teachers, posts] = await Promise.all([
        rowsOrEmpty(anonDb.from("vacancies").select("id, updated_at, created_at").eq("status", "Active").limit(20000)),
        rowsOrEmpty(anonDb.from("public_teachers").select("id, updated_at, created_at").limit(20000)),
        rowsOrEmpty(anonDb.from("blog_posts").select("slug, updated_at, created_at").limit(5000)),
      ]);
      return buildSitemap(siteUrl(), { vacancies, teachers, posts: posts.filter((p) => p.slug) });
    });
    res.set("Content-Type", "application/xml; charset=utf-8");
    res.set("Cache-Control", "public, max-age=3600");
    res.send(xml);
  }),
  health: (req, res) => {
    res.json({ success: true, data: { status: "ok", service: "FacultyKart API", timestamp: new Date().toISOString() } });
  },

  /** Live platform counters shown on the landing page. */
  stats: asyncHandler(async (req, res) => {
    const data = await cache.remember("public:stats", 30_000, async () => {
      const [teachers, institutes, vacancies] = await Promise.all([
        TeacherModel.countPublic(serviceDb),
        InstituteModel.countPublic(serviceDb),
        VacancyModel.countActive(serviceDb),
      ]);
      return { teachers, institutes, vacancies };
    });
    setPublicCache(res, 15);
    res.json({ success: true, data });
  }),

  settings: asyncHandler(async (req, res) => {
    const data = await cache.remember("public:settings:map", 30_000, () => SettingModel.getMap(anonDb));
    setPublicCache(res, 15);
    res.json({ success: true, data });
  }),

  paymentLinks: asyncHandler(async (req, res) => {
    const data = await cache.remember("public:payment-links", 60_000, () => PaymentLinkModel.listActive(anonDb));
    setPublicCache(res, 30);
    res.json({ success: true, data });
  }),

  formFields: asyncHandler(async (req, res) => {
    const type = req.query.type || "all";
    const data = await cache.remember(`public:form-fields:${type}`, 60_000, () =>
      FormFieldModel.listByType(anonDb, req.query.type)
    );
    setPublicCache(res, 30);
    res.json({ success: true, data });
  }),

  featuredInstitutes: asyncHandler(async (req, res) => {
    const featured = req.query.featured ?? "all";
    const data = await cache.remember(`public:institutes:${featured}`, 30_000, () =>
      InstituteModel.listPublic(anonDb, { featured: req.query.featured })
    );
    setPublicCache(res, 15);
    res.json({ success: true, data });
  }),

  contact: asyncHandler(async (req, res) => {
    const { name, email, role, message } = req.body;
    if (!name || !message) throw ApiError.badRequest("Please enter your name and message.");
    if (!isValidEmail(email)) throw ApiError.badRequest("Please enter a valid email address.");

    const inquiry = await InquiryModel.create(serviceDb, {
      name: String(name).trim().slice(0, 200),
      email: String(email).trim().toLowerCase(),
      role: role ? String(role).slice(0, 50) : null,
      message: String(message).trim().slice(0, 5000),
    });
    EmailService.background(EmailService.send(inquiry.email, "inquiryAck", { name: inquiry.name }));
    const notifyTargets = [
      ...new Set(
        [config.email.adminNotifyEmail, config.email.aliases?.contact, config.adminEmail]
          .map((addr) => String(addr || "").trim().toLowerCase())
          .filter(Boolean)
      ),
    ];
    for (const target of notifyTargets) {
      EmailService.background(
        EmailService.send(
          target,
          "inquiryAdmin",
          {
            name: inquiry.name,
            email: inquiry.email,
            role: inquiry.role,
            message: inquiry.message,
          },
          { replyTo: inquiry.email }
        )
      );
    }
    res.status(201).json({ success: true, data: { id: inquiry.id } });
  }),
};
