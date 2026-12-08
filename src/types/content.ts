/**
 * Frozen cross-worker TypeScript contract for Blog, Thinking Notes, Search, Backlinks & Graph.
 * Phase 2A Bootstrap — read-only during Phase 2B parallel build.
 *
 * Worker B (`content-pipeline-builder`) MUST implement and export all functions described in
 * `MarkdownPipelineContract` from `src/lib/markdown/index.ts`.
 */

import type { ExplorerNode } from "./shell.ts";

export type ContentKind = "blog" | "note";

export type ContentLang = "zh" | "en" | "bilingual";

export type BlogCategory =
  | "essay"
  | "research"
  | "engineering"
  | "reflection"
  | "tutorial";

export type NoteMaturity = "seedling" | "budding" | "evergreen";

export interface PaperRef {
  title: string;
  authors?: string;
  venue?: string;
  year?: number;
  url?: string;
}

export interface ReadingStats {
  minutes: number;
  words: number;
  cjkChars: number;
  labelZh: string;
  labelEn: string;
}

export interface ContentSummaryBase {
  id: string;
  /** Normalized decoded path without leading slash (e.g. "blog/my-post" or "notes/llm-rl/score-centering"). */
  slug: string;
  /** Canonical URL path with leading slash (e.g. "/blog/my-post" or "/notes/llm-rl/score-centering"). */
  href: string;
  kind: ContentKind;
  title: string;
  description: string;
  pubDate: Date;
  updatedDate?: Date;
  draft: boolean;
  tags: string[];
  aliases: string[];
  lang: ContentLang;
  toc: boolean;
  math: boolean;
  showProperties: boolean;
  pinned: boolean;
  readingMinutes: number;
  readingLabel: string;
}

export interface BlogPostSummary extends ContentSummaryBase {
  kind: "blog";
  category: BlogCategory;
  series?: string;
  featured: boolean;
}

export interface NoteSummary extends ContentSummaryBase {
  kind: "note";
  folder: string;
  folderLabel: string;
  maturity: NoteMaturity;
  paperRef?: PaperRef;
}

export type WritingSummary = BlogPostSummary | NoteSummary;

export interface RecentNoteItem {
  title: string;
  href: string;
  slug: string;
  kind: ContentKind;
  pubDate: Date;
  tags: string[];
  folderLabel?: string;
}

export interface BacklinkItem {
  slug: string;
  href: string;
  title: string;
  kind: ContentKind;
  excerpt?: string;
}

export interface NotePropertyRow {
  key: string;
  label: string;
  value: string | string[];
  type: "text" | "date" | "tags" | "link" | "status";
  href?: string;
}

export type GraphNodeKind = "page" | "blog" | "note" | "tag";

export interface GraphNode {
  id: string;
  title: string;
  href: string;
  kind: GraphNodeKind;
  folder?: string;
  tags?: string[];
}

export interface GraphEdge {
  source: string;
  target: string;
}

export interface GraphData {
  nodes: GraphNode[];
  edges: GraphEdge[];
}

export type SearchRecordType = "page" | "blog" | "note" | "publication";

export interface SearchRecord {
  id: string;
  slug: string;
  href: string;
  type: SearchRecordType;
  title: string;
  description: string;
  /** Plain-text searchable body snippet (stripped of markdown syntax). */
  content: string;
  /** Short preview excerpt rendered in the split-pane Search modal. */
  excerpt: string;
  tags: string[];
  folder?: string;
  date?: string;
  venue?: string;
}

export interface TagSummary {
  tag: string;
  slug: string;
  count: number;
  items: WritingSummary[];
}

export interface NoteFolderGroup {
  folder: string;
  label: string;
  href: string;
  description?: string;
  notes: NoteSummary[];
}

/**
 * Required exports from `src/lib/markdown/index.ts` (implemented by Worker B, consumed by Workers A & C).
 */
export interface MarkdownPipelineContract {
  normalizeSlug(raw: string): string;
  getPublishedBlogPosts(): Promise<BlogPostSummary[]>;
  getPublishedNotes(): Promise<NoteSummary[]>;
  getAllWriting(): Promise<WritingSummary[]>;
  getRecentWriting(limit?: number): Promise<RecentNoteItem[]>;
  getExplorerTree(): Promise<ExplorerNode[]>;
  getBacklinksForSlug(slug: string): Promise<BacklinkItem[]>;
  getKnowledgeGraph(): Promise<GraphData>;
  getTagSummaries(): Promise<TagSummary[]>;
  getNoteFolderGroups(): Promise<NoteFolderGroup[]>;
}
