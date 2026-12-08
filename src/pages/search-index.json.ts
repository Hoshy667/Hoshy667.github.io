import type { APIRoute } from "astro";
import type { SearchRecord } from "../types/content.ts";
import {
  formatDateIso,
  getFolderLabel,
  getRawBlogEntries,
  getRawNoteEntries,
  normalizeSlug,
  slugToHref,
  stripMarkdownToPlain,
  tagToSlug,
} from "../lib/markdown/index.ts";
import {
  getExperienceData,
  getProfileData,
  getPublicationsData,
  getResearchData,
} from "../lib/academic/loader.ts";

function makeExcerpt(plain: string, maxLen = 220): string {
  if (plain.length <= maxLen) return plain;
  return `${plain.slice(0, maxLen).trim()}…`;
}

function filterValidTags(rawTags: Array<string | undefined>, validSet: Set<string>): string[] {
  const out: string[] = [];
  const seen = new Set<string>();
  for (const t of rawTags) {
    if (!t) continue;
    const slug = tagToSlug(t);
    if (slug && validSet.has(slug) && !seen.has(slug)) {
      seen.add(slug);
      out.push(slug);
    }
  }
  return out;
}

export const GET: APIRoute = async () => {
  const records: SearchRecord[] = [];

  // Gather writing first so we know the exact set of existing `/tags/<slug>` routes.
  const [rawBlogs, rawNotes] = await Promise.all([
    getRawBlogEntries(),
    getRawNoteEntries(),
  ]);

  const validTagSlugs = new Set<string>();
  for (const entry of [...rawBlogs, ...rawNotes]) {
    for (const tag of entry.data.tags) {
      validTagSlugs.add(tagToSlug(tag));
    }
  }

  // 1. Academic static pages
  const profile = getProfileData();
  const research = getResearchData();
  const publications = getPublicationsData();
  const experience = getExperienceData();

  const homePlain = [
    profile.name,
    profile.nameNative ?? "",
    profile.role,
    profile.affiliation,
    profile.tagline,
    ...profile.bioParagraphs.map(stripMarkdownToPlain),
    ...research.interests.map((r) => `${r.title} ${r.summary} ${r.keywords.join(" ")}`),
  ]
    .filter(Boolean)
    .join(" ");

  records.push({
    id: "page:index",
    slug: "index",
    href: "/",
    type: "page",
    title: `${profile.nameNative ?? profile.name} · 学术主页`,
    description: profile.tagline,
    content: homePlain,
    excerpt: makeExcerpt(homePlain),
    tags: filterValidTags(
      research.interests.map((r) => r.relatedTag),
      validTagSlugs,
    ),
  });

  records.push({
    id: "page:publications",
    slug: "publications",
    href: "/publications",
    type: "page",
    title: "论文发表 / Publications",
    description:
      publications.intro ||
      `共收录 ${publications.publications.length} 篇学术论文与预印本，支持筛选与 BibTeX 复制。`,
    content: publications.publications
      .map((p) => `${p.title} ${p.venueShort} ${p.year} ${p.tldr ?? ""}`)
      .join(" "),
    excerpt: makeExcerpt(
      publications.intro ||
        publications.publications.map((p) => `${p.venueShort}: ${p.title}`).join(" · "),
    ),
    tags: filterValidTags(
      publications.publications.flatMap((p) => p.tags),
      validTagSlugs,
    ),
  });

  const cvPlain = [
    ...experience.education.map((e) => `${e.institution} ${e.degree} ${e.period}`),
    ...experience.experience.map((e) => `${e.organization} ${e.role} ${e.summary}`),
    ...experience.awards.map((a) => `${a.year} ${a.title}`),
  ].join(" ");

  records.push({
    id: "page:cv",
    slug: "cv",
    href: "/cv",
    type: "page",
    title: "简历 / CV",
    description: "教育背景、研究经历、荣誉奖项与学术服务。",
    content: cvPlain,
    excerpt: makeExcerpt(cvPlain),
    tags: [],
  });

  // 2. Blog posts
  for (const entry of rawBlogs) {
    const slug = `blog/${normalizeSlug(entry.id)}`;
    const plain = stripMarkdownToPlain(entry.body ?? "");
    records.push({
      id: `blog:${entry.id}`,
      slug,
      href: slugToHref(slug),
      type: "blog",
      title: entry.data.title,
      description: entry.data.description ?? "",
      content: plain.slice(0, 4000),
      excerpt: entry.data.description || makeExcerpt(plain),
      tags: entry.data.tags.map(tagToSlug),
      folder: "博客",
      date: formatDateIso(entry.data.pubDate),
    });
  }

  // 3. Thinking notes
  for (const entry of rawNotes) {
    const cleanId = normalizeSlug(entry.id);
    const slug = `notes/${cleanId}`;
    const topFolder = cleanId.includes("/") ? cleanId.split("/")[0] : "general";
    const folder = entry.data.folder ?? topFolder;
    const plain = stripMarkdownToPlain(entry.body ?? "");
    records.push({
      id: `note:${entry.id}`,
      slug,
      href: slugToHref(slug),
      type: "note",
      title: entry.data.title,
      description: entry.data.description ?? "",
      content: plain.slice(0, 4000),
      excerpt: entry.data.description || makeExcerpt(plain),
      tags: entry.data.tags.map(tagToSlug),
      folder: getFolderLabel(folder),
      date: formatDateIso(entry.data.pubDate),
    });
  }

  // 4. Individual Publications (anchor matches `id="pub-${pub.id}"` on PublicationCard)
  for (const pub of publications.publications) {
    const authorNames = pub.authors.map((a) => a.name).join(", ");
    const plain = [
      pub.title,
      authorNames,
      pub.venue,
      pub.venueShort,
      pub.tldr ?? "",
      pub.abstract ?? "",
    ]
      .filter(Boolean)
      .join(" ");
    records.push({
      id: `pub:${pub.id}`,
      slug: `publications#pub-${pub.id}`,
      href: `/publications#pub-${pub.id}`,
      type: "publication",
      title: pub.title,
      description: `${pub.venueShort} · ${authorNames}`,
      content: plain,
      excerpt: pub.tldr || `${pub.venueShort} — ${authorNames}`,
      tags: filterValidTags(pub.tags, validTagSlugs),
      date: String(pub.year),
      venue: pub.venueShort,
    });
  }

  return new Response(JSON.stringify(records), {
    headers: {
      "Content-Type": "application/json; charset=utf-8",
      "Cache-Control": "public, max-age=3600",
    },
  });
};
