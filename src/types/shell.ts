/**
 * Frozen cross-worker TypeScript contract for Shell, Layout, Navigation, and Theme.
 * Phase 2A Bootstrap — read-only during Phase 2B parallel build.
 *
 * `QuartzLayout.astro` (Worker A) named slots:
 *   - default                : Main center column body
 *   - `before-article`       : Optional content before main body (e.g., ArticleHeader, NoteProperties)
 *   - `after-article`        : Optional content after main body (e.g., Prev/Next navigation)
 *   - `right-sidebar-top`    : Top widget in right sidebar (e.g., LocalGraph)
 *   - `right-sidebar-bottom` : Bottom widget(s) in right sidebar (e.g., Backlinks, RecentNotes)
 */

export type ThemeMode = "dark" | "light";

export type PageType =
  | "home"
  | "academic"
  | "blog-list"
  | "note-list"
  | "article"
  | "tag"
  | "404";

export interface TocHeading {
  depth: number;
  slug: string;
  text: string;
}

export interface BreadcrumbItem {
  label: string;
  href?: string;
}

export type ExplorerNodeKind = "page" | "folder" | "post" | "note";

export interface ExplorerNode {
  title: string;
  slug: string;
  href: string;
  kind: ExplorerNodeKind;
  /** Optional leading emoji/icon (defaults to "📁" for folders and "📄" for files). */
  icon?: string;
  folderPath?: string;
  count?: number;
  defaultOpen?: boolean;
  children?: ExplorerNode[];
}

export interface QuickNavLink {
  label: string;
  href: string;
  icon?: string;
  matchPrefix?: string;
}

export interface BaseHeadProps {
  title: string;
  description?: string;
  currentPath: string;
  ogType?: "website" | "article";
  ogImage?: string;
  publishedTime?: string;
  modifiedTime?: string;
  lang?: string;
  defaultTheme?: ThemeMode;
  siteName?: string;
  titleSuffix?: string;
}

export interface QuartzLayoutProps {
  title: string;
  description?: string;
  currentPath: string;
  /** Canonical decoded slug written to `<body data-slug={slug}>` for active Explorer & Graph seed. */
  slug?: string;
  pageType?: PageType;
  breadcrumbs?: BreadcrumbItem[];
  headings?: TocHeading[];
  /** Controls right-sidebar collapsible TOC rendering (defaults true when headings exist). */
  showToc?: boolean;
  /** Controls 3-col vs 2-col layout (false on folder/tag index pages). */
  showRightSidebar?: boolean;
  /** Controls Reader Mode icon in left toolbar (false on folder/tag list pages per reference template). */
  showReaderMode?: boolean;
  ogType?: "website" | "article";
  ogImage?: string;
  publishedTime?: string;
  modifiedTime?: string;
  lang?: string;
}
