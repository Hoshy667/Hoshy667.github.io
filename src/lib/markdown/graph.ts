import type {
  BacklinkItem,
  GraphData,
  GraphEdge,
  GraphNode,
  WritingSummary,
} from "../../types/content.ts";
import { buildWikilinkLookup, resolveWikilinkTarget } from "./remark-wikilinks.ts";
import { normalizeSlug, slugToHref, stripMarkdownToPlain, tagToSlug } from "./slug.ts";

export interface RawWritingEntry {
  summary: WritingSummary;
  body: string;
}

const WIKILINK_RE = /\[\[([^\]]+)\]\]/g;
const MD_INTERNAL_LINK_RE = /\[[^\]]+\]\((\/(?:blog|notes|publications|cv|tags)[^)\s]*)\)/g;

function extractSnippet(body: string, matchIndex: number): string {
  const start = Math.max(0, matchIndex - 50);
  const end = Math.min(body.length, matchIndex + 110);
  const raw = body.slice(start, end);
  const clean = stripMarkdownToPlain(raw);
  return clean.length > 100 ? `${clean.slice(0, 100)}…` : clean;
}

export function extractOutgoingSlugs(
  body: string,
  lookup: ReturnType<typeof buildWikilinkLookup>,
): Array<{ targetSlug: string; excerpt: string }> {
  const results: Array<{ targetSlug: string; excerpt: string }> = [];
  const seen = new Set<string>();

  // Remove fenced code blocks and inline code spans before scanning links
  const withoutFences = body
    .replace(/```[\s\S]*?```/g, (m) => " ".repeat(m.length))
    .replace(/`[^`\n]+`/g, (m) => " ".repeat(m.length));

  WIKILINK_RE.lastIndex = 0;
  let match: RegExpExecArray | null;
  while ((match = WIKILINK_RE.exec(withoutFences)) !== null) {
    const inner = match[1].trim();
    const pipeIdx = inner.indexOf("|");
    const rawTarget = pipeIdx === -1 ? inner : inner.slice(0, pipeIdx).trim();
    const { entry } = resolveWikilinkTarget(rawTarget, lookup);
    if (entry && !seen.has(entry.slug)) {
      seen.add(entry.slug);
      results.push({
        targetSlug: entry.slug,
        excerpt: extractSnippet(withoutFences, match.index),
      });
    }
  }

  MD_INTERNAL_LINK_RE.lastIndex = 0;
  while ((match = MD_INTERNAL_LINK_RE.exec(withoutFences)) !== null) {
    const rawHref = match[1];
    const targetSlug = normalizeSlug(rawHref);
    if (targetSlug && !seen.has(targetSlug)) {
      seen.add(targetSlug);
      results.push({
        targetSlug,
        excerpt: extractSnippet(withoutFences, match.index),
      });
    }
  }

  return results;
}

export interface ComputedGraphBundle {
  graph: GraphData;
  backlinksBySlug: Map<string, BacklinkItem[]>;
}

interface InMemoryLookupEntry {
  slug: string;
  href: string;
  title: string;
}

function buildLookupFromEntries(
  entries: RawWritingEntry[],
): Map<string, InMemoryLookupEntry> {
  const map = new Map<string, InMemoryLookupEntry>();
  const register = (key: string, entry: InMemoryLookupEntry) => {
    const normalized = normalizeSlug(key).toLowerCase();
    if (normalized && !map.has(normalized)) {
      map.set(normalized, entry);
    }
  };

  const staticPages: Array<[string[], InMemoryLookupEntry]> = [
    [["index", "home", "主页"], { slug: "index", href: "/", title: "主页" }],
    [
      ["publications", "papers", "论文发表"],
      { slug: "publications", href: "/publications", title: "论文发表" },
    ],
    [["cv", "resume", "简历"], { slug: "cv", href: "/cv", title: "简历 / CV" }],
    [["blog", "博客"], { slug: "blog", href: "/blog", title: "博客" }],
    [["notes", "思考笔记"], { slug: "notes", href: "/notes", title: "思考笔记" }],
  ];
  for (const [keys, entry] of staticPages) {
    for (const k of keys) register(k, entry);
  }

  for (const { summary } of entries) {
    const item: InMemoryLookupEntry = {
      slug: summary.slug,
      href: summary.href,
      title: summary.title,
    };
    register(summary.slug, item);
    const slashIdx = summary.slug.indexOf("/");
    if (slashIdx !== -1) {
      register(summary.slug.slice(slashIdx + 1), item);
    }
    const basename = summary.slug.split("/").pop() ?? summary.slug;
    register(basename, item);
    register(summary.title, item);
    for (const alias of summary.aliases) {
      register(alias, item);
    }
  }
  return map;
}

export function computeGraphAndBacklinks(
  entries: RawWritingEntry[],
  academicLinks: Array<{ sourceSlug: string; targetSlug: string }> = [],
): ComputedGraphBundle {
  const lookup = buildLookupFromEntries(entries);
  const nodeMap = new Map<string, GraphNode>();
  const edgeSet = new Set<string>();
  const edges: GraphEdge[] = [];
  const backlinksBySlug = new Map<string, BacklinkItem[]>();

  const addNode = (node: GraphNode) => {
    if (!nodeMap.has(node.id)) {
      nodeMap.set(node.id, node);
    }
  };

  const addEdge = (source: string, target: string) => {
    if (!source || !target || source === target) return;
    if (!nodeMap.has(source) || !nodeMap.has(target)) return;
    const key = source < target ? `${source}<->${target}` : `${target}<->${source}`;
    if (edgeSet.has(key)) return;
    edgeSet.add(key);
    edges.push({ source, target });
  };

  // Core academic pages
  addNode({ id: "index", title: "主页", href: "/", kind: "page" });
  addNode({
    id: "publications",
    title: "论文发表",
    href: "/publications",
    kind: "page",
  });
  addNode({ id: "cv", title: "简历 / CV", href: "/cv", kind: "page" });

  // Content nodes & tag nodes
  for (const { summary } of entries) {
    addNode({
      id: summary.slug,
      title: summary.title,
      href: summary.href,
      kind: summary.kind,
      folder: summary.kind === "note" ? summary.folder : "blog",
      tags: summary.tags,
    });
    for (const tag of summary.tags) {
      const tagSlug = `tags/${tagToSlug(tag)}`;
      addNode({
        id: tagSlug,
        title: `#${tag}`,
        href: slugToHref(tagSlug),
        kind: "tag",
      });
    }
  }

  // Connect home -> publications & cv so local graph on Home always has meaningful topology
  addEdge("index", "publications");
  addEdge("index", "cv");

  // Connect writing links (wikilinks + markdown internal links) & tags
  for (const { summary, body } of entries) {
    for (const tag of summary.tags) {
      addEdge(summary.slug, `tags/${tagToSlug(tag)}`);
    }

    const outgoing = extractOutgoingSlugs(body, lookup);
    for (const { targetSlug, excerpt } of outgoing) {
      addEdge(summary.slug, targetSlug);
      if (targetSlug !== summary.slug) {
        const list = backlinksBySlug.get(targetSlug) ?? [];
        if (!list.some((item) => item.slug === summary.slug)) {
          list.push({
            slug: summary.slug,
            href: summary.href,
            title: summary.title,
            kind: summary.kind,
            excerpt,
          });
          backlinksBySlug.set(targetSlug, list);
        }
      }
    }
  }

  // Connect recent writing & academic cross-links to Home/Publications
  for (const { sourceSlug, targetSlug } of academicLinks) {
    addEdge(normalizeSlug(sourceSlug), normalizeSlug(targetSlug));
  }
  for (const { summary } of entries.slice(0, 4)) {
    addEdge("index", summary.slug);
  }

  return {
    graph: {
      nodes: Array.from(nodeMap.values()),
      edges,
    },
    backlinksBySlug,
  };
}
