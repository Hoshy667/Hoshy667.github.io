import type { ExplorerNode } from "../../types/shell.ts";
import type { BlogPostSummary, NoteFolderGroup } from "../../types/content.ts";

function compareByTitle(a: string, b: string): number {
  return a.localeCompare(b, "zh-CN", { numeric: true, sensitivity: "base" });
}

/**
 * Builds the Quartz-faithful Explorer (`探索`) tree:
 *   📁 博客 (/blog)
 *     📄 ...
 *   📁 思考笔记 (/notes)
 *     📁 LLM & RL (/notes/llm-rl)
 *       📄 ...
 *     📁 生成模型 (/notes/generative-models)
 *       📄 ...
 *     ...
 */
export function buildExplorerTree(
  blogPosts: BlogPostSummary[],
  noteFolders: NoteFolderGroup[],
): ExplorerNode[] {
  const blogChildren: ExplorerNode[] = blogPosts.map((post) => ({
    title: post.title,
    slug: post.slug,
    href: post.href,
    kind: "post",
    icon: "📄",
  }));

  const noteFolderNodes: ExplorerNode[] = noteFolders.map((group) => ({
    title: group.label,
    slug: `notes/${group.folder}`,
    href: group.href,
    kind: "folder",
    icon: "📁",
    folderPath: `notes/${group.folder}`,
    count: group.notes.length,
    defaultOpen: true,
    children: [...group.notes]
      .sort((a, b) => compareByTitle(a.title, b.title))
      .map((note) => ({
        title: note.title,
        slug: note.slug,
        href: note.href,
        kind: "note" as const,
        icon: "📄",
      })),
  }));

  return [
    {
      title: "博客",
      slug: "blog",
      href: "/blog",
      kind: "folder",
      icon: "📁",
      folderPath: "blog",
      count: blogChildren.length,
      defaultOpen: true,
      children: blogChildren,
    },
    {
      title: "思考笔记",
      slug: "notes",
      href: "/notes",
      kind: "folder",
      icon: "📁",
      folderPath: "notes",
      count: noteFolders.reduce((acc, g) => acc + g.notes.length, 0),
      defaultOpen: true,
      children: noteFolderNodes,
    },
  ];
}
