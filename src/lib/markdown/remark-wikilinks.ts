import fs from "node:fs";
import path from "node:path";
import { fileURLToPath } from "node:url";
import { normalizeSlug, slugToHref } from "./slug.ts";

interface MdastNode {
  type: string;
  value?: string;
  url?: string;
  children?: MdastNode[];
  data?: {
    hName?: string;
    hProperties?: Record<string, unknown>;
  };
}

interface LookupEntry {
  slug: string;
  href: string;
  title: string;
}

const CANDIDATE_CONTENT_ROOT = fileURLToPath(new URL("../../content", import.meta.url));
const CONTENT_ROOT = fs.existsSync(CANDIDATE_CONTENT_ROOT)
  ? CANDIDATE_CONTENT_ROOT
  : path.resolve(process.cwd(), "src/content");

function parseSimpleFrontmatter(raw: string): { title?: string; aliases: string[] } {
  const match = /^---\r?\n([\s\S]*?)\r?\n---/.exec(raw);
  if (!match) return { aliases: [] };
  const fm = match[1];
  const titleMatch = /^title:\s*["']?(.+?)["']?\s*$/m.exec(fm);
  const title = titleMatch?.[1]?.trim();

  const aliases: string[] = [];
  const inlineAliasMatch = /^aliases:\s*\[([^\]]*)\]\s*$/m.exec(fm);
  if (inlineAliasMatch) {
    for (const part of inlineAliasMatch[1].split(",")) {
      const cleaned = part.trim().replace(/^["']|["']$/g, "");
      if (cleaned) aliases.push(cleaned);
    }
  } else {
    const blockMatch = /^aliases:\s*\r?\n((?:[ \t]+-[^\r\n]+\r?\n?)+)/m.exec(fm);
    if (blockMatch) {
      for (const line of blockMatch[1].split(/\r?\n/)) {
        const item = line.replace(/^[ \t]*-\s*/, "").trim().replace(/^["']|["']$/g, "");
        if (item) aliases.push(item);
      }
    }
  }
  return { title, aliases };
}

function walkContentFiles(dir: string, out: string[] = []): string[] {
  if (!fs.existsSync(dir)) return out;
  for (const entry of fs.readdirSync(dir, { withFileTypes: true })) {
    if (entry.name.startsWith(".")) continue;
    const full = path.join(dir, entry.name);
    if (entry.isDirectory()) {
      walkContentFiles(full, out);
    } else if (/\.(md|mdx)$/i.test(entry.name)) {
      out.push(full);
    }
  }
  return out;
}

let cachedLookup: Map<string, LookupEntry> | null = null;
let cachedAt = 0;

export function buildWikilinkLookup(forceRefresh = false): Map<string, LookupEntry> {
  const now = Date.now();
  if (!forceRefresh && cachedLookup && now - cachedAt < 2000) {
    return cachedLookup;
  }

  const map = new Map<string, LookupEntry>();
  const register = (key: string, entry: LookupEntry) => {
    const normalized = normalizeSlug(key).toLowerCase();
    if (normalized && !map.has(normalized)) {
      map.set(normalized, entry);
    }
  };

  // Register top-level academic routes
  const staticPages: Array<[string[], LookupEntry]> = [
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

  const files = walkContentFiles(CONTENT_ROOT);
  for (const absFile of files) {
    const rel = path.relative(CONTENT_ROOT, absFile).replace(/\\/g, "/");
    const slug = normalizeSlug(rel);
    const href = slugToHref(slug);
    const raw = fs.readFileSync(absFile, "utf8");
    const fm = parseSimpleFrontmatter(raw);
    const basename = normalizeSlug(path.basename(rel));
    const title = fm.title ?? basename;
    const entry: LookupEntry = { slug, href, title };

    // Full path (e.g. "notes/llm-rl/score-centering-derivation")
    register(slug, entry);
    // Relative path without top collection prefix (e.g. "llm-rl/score-centering-derivation")
    const slashIdx = slug.indexOf("/");
    if (slashIdx !== -1) {
      register(slug.slice(slashIdx + 1), entry);
    }
    // Shortest basename (Quartz default shortest link resolution)
    register(basename, entry);
    // Title & aliases
    if (fm.title) register(fm.title, entry);
    for (const alias of fm.aliases) {
      register(alias, entry);
    }
  }

  cachedLookup = map;
  cachedAt = now;
  return map;
}

export function resolveWikilinkTarget(
  rawTarget: string,
  lookup?: Map<string, LookupEntry>,
): { entry?: LookupEntry; anchor: string } {
  const dict = lookup ?? buildWikilinkLookup();
  const hashIdx = rawTarget.indexOf("#");
  const targetPath = hashIdx === -1 ? rawTarget.trim() : rawTarget.slice(0, hashIdx).trim();
  const rawAnchor = hashIdx === -1 ? "" : rawTarget.slice(hashIdx + 1).trim();
  const anchor = rawAnchor
    ? `#${rawAnchor.toLowerCase().replace(/\s+/g, "-")}`
    : "";

  if (!targetPath) {
    return { anchor };
  }

  const key = normalizeSlug(targetPath).toLowerCase();
  const entry = dict.get(key);
  return { entry, anchor };
}

// Matches [[target|label]] or [[target]] OR ==highlight==
const INLINE_TOKEN_RE = /\[\[([^\]]+)\]\]|==([^=\n]+)==/g;

function transformInline(node: MdastNode, lookup: Map<string, LookupEntry>): void {
  if (!node.children || !Array.isArray(node.children)) return;
  if (node.type === "link" || node.type === "code" || node.type === "inlineCode") {
    return;
  }

  const nextChildren: MdastNode[] = [];
  for (const child of node.children) {
    if (child.type === "text" && typeof child.value === "string") {
      const value = child.value;
      INLINE_TOKEN_RE.lastIndex = 0;
      let lastIndex = 0;
      let match: RegExpExecArray | null;
      let matched = false;

      while ((match = INLINE_TOKEN_RE.exec(value)) !== null) {
        matched = true;
        if (match.index > lastIndex) {
          nextChildren.push({ type: "text", value: value.slice(lastIndex, match.index) });
        }

        if (match[1] !== undefined) {
          // Wikilink [[target|label]] or [[target]]
          const rawInner = match[1].trim();
          const pipeIdx = rawInner.indexOf("|");
          const rawTarget = pipeIdx === -1 ? rawInner : rawInner.slice(0, pipeIdx).trim();
          const explicitLabel = pipeIdx === -1 ? "" : rawInner.slice(pipeIdx + 1).trim();

          const { entry, anchor } = resolveWikilinkTarget(rawTarget, lookup);
          const displayLabel =
            explicitLabel ||
            entry?.title ||
            rawTarget.replace(/#.*$/, "").split("/").pop() ||
            rawTarget;

          if (entry) {
            nextChildren.push({
              type: "link",
              url: `${entry.href}${anchor}`,
              data: {
                hName: "a",
                hProperties: {
                  href: `${entry.href}${anchor}`,
                  className: ["internal"],
                  "data-slug": entry.slug,
                },
              },
              children: [{ type: "text", value: displayLabel }],
            });
          } else if (!rawTarget.replace(/#.*$/, "") && anchor) {
            // Same-page anchor [[#heading|label]]
            nextChildren.push({
              type: "link",
              url: anchor,
              data: {
                hName: "a",
                hProperties: {
                  href: anchor,
                  className: ["internal"],
                },
              },
              children: [{ type: "text", value: displayLabel }],
            });
          } else {
            nextChildren.push({
              type: "wikilinkBroken",
              data: {
                hName: "a",
                hProperties: {
                  href: "#",
                  className: ["internal", "broken"],
                  ariaDisabled: "true",
                  title: `未找到目标笔记: ${rawTarget}`,
                },
              },
              children: [{ type: "text", value: displayLabel }],
            });
          }
        } else if (match[2] !== undefined) {
          // Obsidian highlight ==text==
          nextChildren.push({
            type: "obsidianHighlight",
            data: {
              hName: "mark",
              hProperties: { className: ["text-highlight"] },
            },
            children: [{ type: "text", value: match[2] }],
          });
        }

        lastIndex = INLINE_TOKEN_RE.lastIndex;
      }

      if (matched) {
        if (lastIndex < value.length) {
          nextChildren.push({ type: "text", value: value.slice(lastIndex) });
        }
      } else {
        nextChildren.push(child);
      }
    } else {
      transformInline(child, lookup);
      nextChildren.push(child);
    }
  }
  node.children = nextChildren;
}

/**
 * Remark plugin resolving Obsidian `[[target]]` / `[[target|label]]` wikilinks
 * and `==highlight==` marks across `src/content/blog` and `src/content/notes`.
 */
export function remarkWikilinks() {
  return (tree: unknown): void => {
    const lookup = buildWikilinkLookup();
    transformInline(tree as MdastNode, lookup);
  };
}
