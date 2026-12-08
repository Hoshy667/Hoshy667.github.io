import { z } from "astro/zod";

/**
 * Zod v4 validation schemas for `src/data/*.yaml`.
 * Mirrors frozen TypeScript contracts in `src/types/academic.ts` & `src/types/shell.ts`.
 */

const safeHrefSchema = z
  .string()
  .trim()
  .min(1, "Link URL must not be empty")
  .refine(
    (val) =>
      val.startsWith("https://") ||
      val.startsWith("http://") ||
      (val.startsWith("/") && !val.startsWith("//")) ||
      val.startsWith("#") ||
      val.startsWith("mailto:"),
    { message: "URL must start with https://, http://, /, #, or mailto:" },
  );

export const themeModeSchema = z.enum(["dark", "light"]);

export const quickNavLinkSchema = z.object({
  label: z.string().trim().min(1),
  href: safeHrefSchema,
  icon: z.string().trim().optional(),
  matchPrefix: z.string().trim().optional(),
});

export const socialIconKeySchema = z.enum([
  "scholar",
  "github",
  "arxiv",
  "orcid",
  "twitter",
  "zhihu",
  "email",
  "rss",
  "cv",
  "website",
]);

export const socialLinkSchema = z.object({
  label: z.string().trim().min(1),
  icon: socialIconKeySchema,
  url: safeHrefSchema,
  external: z.boolean().optional(),
});

export const friendLinkSchema = z.object({
  name: z.string().trim().min(1),
  url: safeHrefSchema,
  description: z.string().trim().optional(),
});

export const footerLinkSchema = z.object({
  label: z.string().trim().min(1),
  url: safeHrefSchema,
  external: z.boolean().optional(),
});

export const navigationDataSchema = z.object({
  siteTitle: z.string().trim().min(1),
  siteSubtitle: z.string().trim().optional(),
  titleSuffix: z.string().trim().min(1),
  baseUrl: z.url(),
  locale: z.string().trim().min(1).default("zh"),
  defaultTheme: themeModeSchema.default("dark"),
  quickLinks: z.array(quickNavLinkSchema).default([]),
  footerCredit: z.string().trim().optional(),
  footerLinks: z.array(footerLinkSchema).default([]),
  friendLinks: z.array(friendLinkSchema).default([]),
});

export const contactNoteSchema = z.object({
  label: z.string().trim().min(1),
  value: z.string().trim().min(1),
  href: safeHrefSchema.optional(),
});

export const profileDataSchema = z.object({
  name: z.string().trim().min(1),
  nameNative: z.string().trim().optional(),
  handle: z.string().trim().optional(),
  role: z.string().trim().min(1),
  affiliation: z.string().trim().min(1),
  affiliationUrl: safeHrefSchema.optional(),
  location: z.string().trim().optional(),
  avatar: safeHrefSchema.optional(),
  avatarAlt: z.string().trim().optional(),
  bannerSubtitle: z.string().trim().optional(),
  emailUser: z.string().trim().min(1),
  emailDomain: z.string().trim().min(1),
  cvUrl: safeHrefSchema.optional(),
  tagline: z.string().trim().min(1),
  bioParagraphs: z.array(z.string().trim().min(1)).min(1),
  socials: z.array(socialLinkSchema).default([]),
  contactNotes: z.array(contactNoteSchema).optional(),
});

export const researchInterestSchema = z.object({
  id: z.string().trim().min(1),
  title: z.string().trim().min(1),
  summary: z.string().trim().min(1),
  keywords: z.array(z.string().trim().min(1)).default([]),
  relatedTag: z.string().trim().min(1).optional(),
  relatedFolder: safeHrefSchema.optional(),
});

export const researchDataSchema = z.object({
  intro: z.string().trim().optional(),
  interests: z.array(researchInterestSchema).default([]),
});

export const venueTypeSchema = z.enum([
  "conference",
  "journal",
  "preprint",
  "workshop",
  "thesis",
]);

export const publicationAuthorSchema = z.object({
  name: z.string().trim().min(1),
  url: safeHrefSchema.optional(),
  isSelf: z.boolean().optional(),
  isEqualContrib: z.boolean().optional(),
  isCorresponding: z.boolean().optional(),
});

export const publicationLinksSchema = z.object({
  pdf: safeHrefSchema.optional(),
  arxiv: safeHrefSchema.optional(),
  code: safeHrefSchema.optional(),
  project: safeHrefSchema.optional(),
  slides: safeHrefSchema.optional(),
  poster: safeHrefSchema.optional(),
  video: safeHrefSchema.optional(),
  demo: safeHrefSchema.optional(),
  noteSlug: safeHrefSchema.optional(),
});

export const publicationSchema = z.object({
  id: z.string().trim().min(1),
  title: z.string().trim().min(1),
  authors: z.array(publicationAuthorSchema).min(1),
  venue: z.string().trim().min(1),
  venueShort: z.string().trim().min(1),
  venueType: venueTypeSchema,
  year: z.number().int().min(1990).max(2100),
  month: z.number().int().min(1).max(12).optional(),
  selected: z.boolean().default(false),
  award: z.string().trim().min(1).optional(),
  tldr: z.string().trim().optional(),
  abstract: z.string().trim().optional(),
  thumbnail: safeHrefSchema.optional(),
  thumbnailAlt: z.string().trim().optional(),
  tags: z.array(z.string().trim().min(1)).default([]),
  links: publicationLinksSchema.default({}),
  bibtex: z.string().trim().min(1),
});

export const publicationsDataSchema = z.object({
  intro: z.string().trim().optional(),
  publications: z.array(publicationSchema).default([]),
});

export const newsCategorySchema = z.enum([
  "paper",
  "talk",
  "award",
  "position",
  "release",
  "misc",
]);

export const newsItemSchema = z.object({
  date: z
    .string()
    .trim()
    .regex(/^\d{4}-\d{2}(-\d{2})?$/, "Date must be YYYY-MM or YYYY-MM-DD"),
  category: newsCategorySchema,
  highlight: z.boolean().optional(),
  content: z.string().trim().min(1),
});

export const newsDataSchema = z.object({
  items: z.array(newsItemSchema).default([]),
});

export const educationItemSchema = z.object({
  institution: z.string().trim().min(1),
  institutionUrl: safeHrefSchema.optional(),
  degree: z.string().trim().min(1),
  period: z.string().trim().min(1),
  location: z.string().trim().optional(),
  advisor: z.string().trim().optional(),
  advisorUrl: safeHrefSchema.optional(),
  highlights: z.array(z.string().trim().min(1)).optional(),
});

export const experienceItemSchema = z.object({
  organization: z.string().trim().min(1),
  organizationUrl: safeHrefSchema.optional(),
  role: z.string().trim().min(1),
  team: z.string().trim().optional(),
  advisor: z.string().trim().optional(),
  period: z.string().trim().min(1),
  location: z.string().trim().optional(),
  summary: z.string().trim().min(1),
  highlights: z.array(z.string().trim().min(1)).optional(),
});

export const awardItemSchema = z.object({
  year: z.string().trim().min(1),
  title: z.string().trim().min(1),
  issuer: z.string().trim().optional(),
  note: z.string().trim().optional(),
});

export const serviceItemSchema = z.object({
  role: z.string().trim().min(1),
  venues: z.array(z.string().trim().min(1)).min(1),
});

export const teachingItemSchema = z.object({
  period: z.string().trim().min(1),
  course: z.string().trim().min(1),
  role: z.string().trim().min(1),
  institution: z.string().trim().optional(),
});

export const experienceDataSchema = z.object({
  education: z.array(educationItemSchema).default([]),
  experience: z.array(experienceItemSchema).default([]),
  awards: z.array(awardItemSchema).default([]),
  service: z.array(serviceItemSchema).default([]),
  teaching: z.array(teachingItemSchema).optional(),
});
