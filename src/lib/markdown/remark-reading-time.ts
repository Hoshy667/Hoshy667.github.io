import { computeReadingStats } from "./slug.ts";

interface MdastNode {
  type: string;
  value?: string;
  children?: MdastNode[];
}

interface AstroVFile {
  data?: {
    astro?: {
      frontmatter?: Record<string, unknown>;
    };
  };
}

function collectText(node: MdastNode, parts: string[]): void {
  if (!node) return;
  if (node.type === "text" || node.type === "inlineCode") {
    if (typeof node.value === "string") parts.push(node.value);
    return;
  }
  if (node.type === "code") {
    // Count fenced code gently so technical articles get accurate reading estimates.
    if (typeof node.value === "string") {
      const lines = node.value.split("\n").length;
      parts.push(" word ".repeat(Math.min(lines * 2, 120)));
    }
    return;
  }
  if (Array.isArray(node.children)) {
    for (const child of node.children) {
      collectText(child, parts);
    }
  }
}

/**
 * Remark plugin computing bilingual (CJK 400 cpm + English 220 wpm) reading time
 * and injecting it into `file.data.astro.frontmatter`.
 */
export function remarkReadingTime() {
  return (tree: unknown, file: unknown): void => {
    const parts: string[] = [];
    collectText(tree as MdastNode, parts);
    const stats = computeReadingStats(parts.join(" "));

    const vfile = file as AstroVFile;
    if (!vfile.data) vfile.data = {};
    if (!vfile.data.astro) vfile.data.astro = {};
    if (!vfile.data.astro.frontmatter) vfile.data.astro.frontmatter = {};

    vfile.data.astro.frontmatter.readingMinutes = stats.minutes;
    vfile.data.astro.frontmatter.readingLabel = stats.labelZh;
    vfile.data.astro.frontmatter.readingLabelEn = stats.labelEn;
    vfile.data.astro.frontmatter.wordCount = stats.words;
    vfile.data.astro.frontmatter.cjkChars = stats.cjkChars;
  };
}
