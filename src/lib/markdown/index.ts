import { getCollection, type CollectionEntry } from "astro:content";
import type { ExplorerNode } from "../../types/shell.ts";
import type {
  BacklinkItem,
  BlogPostSummary,
  GraphData,
  MarkdownPipelineContract,
  NoteFolderGroup,
  NoteSummary,
  RecentNoteItem,
  TagSummary,
  WritingSummary,
} from "../../types/content.ts";
import { buildExplorerTree } from "./explorer.ts";
import {
  computeGraphAndBacklinks,
  type ComputedGraphBundle,
  type RawWritingEntry,
} from "./graph.ts";
import {
  CATEGORY_LABELS,
  computeReadingStats,
  FOLDER_META,
  formatDateIso,
  formatDateZh,
  getFolderDescription,
  getFolderLabel,
  MATURITY_LABELS,
  normalizeSlug,
  slugToHref,
  stripMarkdownToPlain,
  tagToSlug,
} from "./slug.ts";

export {
  CATEGORY_LABELS,
  computeReadingStats,
  FOLDER_META,
  formatDateIso,
  formatDateZh,
  getFolderDescription,
  getFolderLabel,
  MATURITY_LABELS,
  normalizeSlug,
  slugToHref,
  stripMarkdownToPlain,
  tagToSlug,
};

function isVisibleEntry(draft: boolean): boolean {
  return !draft || import.meta.env.DEV;
}

function toBlogSummary(entry: CollectionEntry<"blog">): BlogPostSummary {
  const cleanId = normalizeSlug(entry.id);
  const slug = `blog/${cleanId}`;
  const stats = computeReadingStats(entry.body ?? "");
  return {
    id: entry.id,
    slug,
    href: slugToHref(slug),
    kind: "blog",
    title: entry.data.title,
    description: entry.data.description ?? "",
    pubDate: entry.data.pubDate,
    updatedDate: entry.data.updatedDate,
    draft: entry.data.draft,
    tags: entry.data.tags,
    aliases: entry.data.aliases,
    lang: entry.data.lang,
    toc: entry.data.toc,
    math: entry.data.math,
    showProperties: entry.data.showProperties,
    pinned: entry.data.pinned,
    readingMinutes: stats.minutes,
    readingLabel: stats.labelZh,
    category: entry.data.category,
    series: entry.data.series,
    featured: entry.data.featured,
  };
}

function toNoteSummary(entry: CollectionEntry<"notes">): NoteSummary {
  const cleanId = normalizeSlug(entry.id);
  const slug = `notes/${cleanId}`;
  const topFolder = cleanId.includes("/") ? cleanId.split("/")[0] : "general";
  const folder = entry.data.folder ?? topFolder;
  const stats = computeReadingStats(entry.body ?? "");
  return {
    id: entry.id,
    slug,
    href: slugToHref(slug),
    kind: "note",
    title: entry.data.title,
    description: entry.data.description ?? "",
    pubDate: entry.data.pubDate,
    updatedDate: entry.data.updatedDate,
    draft: entry.data.draft,
    tags: entry.data.tags,
    aliases: entry.data.aliases,
    lang: entry.data.lang,
    toc: entry.data.toc,
    math: entry.data.math,
    showProperties: entry.data.showProperties,
    pinned: entry.data.pinned,
    readingMinutes: stats.minutes,
    readingLabel: stats.labelZh,
    folder,
    folderLabel: getFolderLabel(folder),
    maturity: entry.data.maturity,
    paperRef: entry.data.paperRef,
  };
}

function sortByDateDesc<T extends { pubDate: Date; pinned?: boolean; title: string }>(
  items: T[],
): T[] {
  return [...items].sort((a, b) => {
    if (Boolean(a.pinned) !== Boolean(b.pinned)) {
      return a.pinned ? -1 : 1;
    }
    const diff = b.pubDate.getTime() - a.pubDate.getTime();
    if (diff !== 0) return diff;
    return a.title.localeCompare(b.title, "zh-CN", { numeric: true });
  });
}

export async function getRawBlogEntries(): Promise<CollectionEntry<"blog">[]> {
  const raw = await getCollection("blog", (entry) => isVisibleEntry(entry.data.draft));
  return raw.sort((a, b) => b.data.pubDate.getTime() - a.data.pubDate.getTime());
}

export async function getRawNoteEntries(): Promise<CollectionEntry<"notes">[]> {
  const raw = await getCollection("notes", (entry) => isVisibleEntry(entry.data.draft));
  return raw.sort((a, b) => b.data.pubDate.getTime() - a.data.pubDate.getTime());
}

export async function getPublishedBlogPosts(): Promise<BlogPostSummary[]> {
  const raw = await getRawBlogEntries();
  return sortByDateDesc(raw.map(toBlogSummary));
}

export async function getPublishedNotes(): Promise<NoteSummary[]> {
  const raw = await getRawNoteEntries();
  return sortByDateDesc(raw.map(toNoteSummary));
}

export async function getAllWriting(): Promise<WritingSummary[]> {
  const [blogs, notes] = await Promise.all([
    getPublishedBlogPosts(),
    getPublishedNotes(),
  ]);
  return sortByDateDesc<WritingSummary>([...blogs, ...notes]);
}

export async function getRecentWriting(limit = 4): Promise<RecentNoteItem[]> {
  const all = await getAllWriting();
  return all.slice(0, limit).map((item) => ({
    title: item.title,
    href: item.href,
    slug: item.slug,
    kind: item.kind,
    pubDate: item.pubDate,
    tags: item.tags,
    folderLabel: item.kind === "note" ? item.folderLabel : "博客",
  }));
}

export async function getNoteFolderGroups(): Promise<NoteFolderGroup[]> {
  const notes = await getPublishedNotes();
  const byFolder = new Map<string, NoteSummary[]>();
  for (const presetFolder of Object.keys(FOLDER_META)) {
    byFolder.set(presetFolder, []);
  }
  for (const note of notes) {
    const arr = byFolder.get(note.folder) ?? [];
    arr.push(note);
    byFolder.set(note.folder, arr);
  }

  const groups: NoteFolderGroup[] = Array.from(byFolder.entries()).map(
    ([folder, folderNotes]) => ({
      folder,
      label: getFolderLabel(folder),
      href: `/notes/${folder}`,
      description: getFolderDescription(folder),
      notes: sortByDateDesc(folderNotes),
    }),
  );

  return groups.sort((a, b) => {
    const oa = FOLDER_META[a.folder]?.order ?? 99;
    const ob = FOLDER_META[b.folder]?.order ?? 99;
    if (oa !== ob) return oa - ob;
    return a.label.localeCompare(b.label, "zh-CN", { numeric: true });
  });
}

export async function getExplorerTree(): Promise<ExplorerNode[]> {
  const [blogs, noteFolders] = await Promise.all([
    getPublishedBlogPosts(),
    getNoteFolderGroups(),
  ]);
  return buildExplorerTree(blogs, noteFolders);
}

export async function getTagSummaries(): Promise<TagSummary[]> {
  const all = await getAllWriting();
  const map = new Map<string, { display: string; items: WritingSummary[] }>();

  for (const item of all) {
    for (const rawTag of item.tags) {
      const slug = tagToSlug(rawTag);
      const existing = map.get(slug);
      if (existing) {
        existing.items.push(item);
      } else {
        map.set(slug, { display: rawTag, items: [item] });
      }
    }
  }

  return Array.from(map.entries())
    .map(([slug, { display, items }]) => ({
      tag: display,
      slug,
      count: items.length,
      items: sortByDateDesc(items),
    }))
    .sort((a, b) => {
      if (b.count !== a.count) return b.count - a.count;
      return a.tag.localeCompare(b.tag, "zh-CN", { sensitivity: "base" });
    });
}

async function loadAcademicCrossLinks(): Promise<
  Array<{ sourceSlug: string; targetSlug: string }>
> {
  const links: Array<{ sourceSlug: string; targetSlug: string }> = [];
  try {
    const loader = await import("../academic/loader.ts");
    const pubs = loader.getPublicationsData();
    for (const pub of pubs.publications) {
      if (pub.links?.noteSlug) {
        links.push({
          sourceSlug: "publications",
          targetSlug: normalizeSlug(pub.links.noteSlug),
        });
        if (pub.selected) {
          links.push({
            sourceSlug: "index",
            targetSlug: normalizeSlug(pub.links.noteSlug),
          });
        }
      }
      for (const tag of pub.tags) {
        links.push({
          sourceSlug: "publications",
          targetSlug: `tags/${tagToSlug(tag)}`,
        });
      }
    }
    const research = loader.getResearchData();
    for (const interest of research.interests) {
      if (interest.relatedTag) {
        links.push({
          sourceSlug: "index",
          targetSlug: `tags/${tagToSlug(interest.relatedTag)}`,
        });
      }
    }
  } catch {
    // Graceful fallback during isolated compilation before Worker C finishes.
  }
  return links;
}

async function computeBundle(): Promise<ComputedGraphBundle> {
  const [rawBlogs, rawNotes, academicLinks] = await Promise.all([
    getRawBlogEntries(),
    getRawNoteEntries(),
    loadAcademicCrossLinks(),
  ]);

  const entries: RawWritingEntry[] = [
    ...rawBlogs.map((e) => ({ summary: toBlogSummary(e), body: e.body ?? "" })),
    ...rawNotes.map((e) => ({ summary: toNoteSummary(e), body: e.body ?? "" })),
  ];

  return computeGraphAndBacklinks(entries, academicLinks);
}

export async function getKnowledgeGraph(): Promise<GraphData> {
  const bundle = await computeBundle();
  return bundle.graph;
}

export async function getBacklinksForSlug(slug: string): Promise<BacklinkItem[]> {
  const bundle = await computeBundle();
  return bundle.backlinksBySlug.get(normalizeSlug(slug)) ?? [];
}

// Compile-time conformance check against frozen contract
const _contractCheck: MarkdownPipelineContract = {
  normalizeSlug,
  getPublishedBlogPosts,
  getPublishedNotes,
  getAllWriting,
  getRecentWriting,
  getExplorerTree,
  getBacklinksForSlug,
  getKnowledgeGraph,
  getTagSummaries,
  getNoteFolderGroups,
};
void _contractCheck;
