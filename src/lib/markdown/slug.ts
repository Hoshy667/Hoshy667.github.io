import type { ReadingStats } from "../../types/content.ts";

export interface FolderMetaInfo {
  label: string;
  description: string;
  order: number;
}

export const FOLDER_META: Record<string, FolderMetaInfo> = {
  "llm-rl": {
    label: "LLM & RL",
    description:
      "大语言模型后训练、策略梯度、RLVR 与奖励/得分中心化等数学推导与实验笔记。",
    order: 1,
  },
  "generative-models": {
    label: "生成模型",
    description:
      "扩散模型、Flow Matching 与 Rectified Flow 的常微分方程视角与采样直觉。",
    order: 2,
  },
  "reading-notes": {
    label: "系统阅读",
    description:
      "机器学习系统、推理引擎源码拆解与论文精读清单（持续迭代更新）。",
    order: 3,
  },
  thinking: {
    label: "随想札记",
    description:
      "关于科研品味、问题选择、长期写作与数字花园方法论的常青思考笔记。",
    order: 4,
  },
};

export const CATEGORY_LABELS: Record<string, string> = {
  essay: "随笔 / Essay",
  research: "研究 / Research",
  engineering: "工程 / Engineering",
  reflection: "思考 / Reflection",
  tutorial: "指南 / Tutorial",
};

export const MATURITY_LABELS: Record<string, string> = {
  seedling: "🌱 seedling",
  budding: "🌿 budding",
  evergreen: "🌳 evergreen",
};

/**
 * Safely decodes URI-encoded paths (supporting CJK slugs) and normalizes slashes & extensions.
 */
export function normalizeSlug(raw: string): string {
  let decoded = raw.trim();
  try {
    decoded = decodeURI(decoded);
  } catch {
    // Keep original string if malformed percent-encoding appears.
  }
  decoded = decoded
    .replace(/\\/g, "/")
    .replace(/[?#].*$/, "")
    .replace(/^\/+|\/+$/g, "")
    .replace(/\.(md|mdx)$/i, "")
    .replace(/\/index$/i, "");

  if (decoded === "" || decoded === "index") {
    return "index";
  }
  return decoded;
}

export function slugToHref(slug: string): string {
  const normalized = normalizeSlug(slug);
  if (normalized === "index") return "/";
  return `/${normalized}`;
}

export function tagToSlug(tag: string): string {
  return normalizeSlug(tag.toLowerCase().replace(/\s+/g, "-"));
}

export function getFolderLabel(folder: string): string {
  return FOLDER_META[folder]?.label ?? folder;
}

export function getFolderDescription(folder: string): string | undefined {
  return FOLDER_META[folder]?.description;
}

export function formatDateZh(date: Date): string {
  const y = date.getFullYear();
  const m = date.getMonth() + 1;
  const d = String(date.getDate()).padStart(2, "0");
  return `${y}年${m}月${d}日`;
}

export function formatDateIso(date: Date): string {
  const y = date.getFullYear();
  const m = String(date.getMonth() + 1).padStart(2, "0");
  const d = String(date.getDate()).padStart(2, "0");
  return `${y}-${m}-${d}`;
}

/**
 * Bilingual CJK (400 chars/min) + Latin (220 words/min) reading-time estimator.
 */
export function computeReadingStats(rawMarkdown: string): ReadingStats {
  const cleaned = stripMarkdownToPlain(rawMarkdown);
  const cjkMatches = cleaned.match(/[\u4e00-\u9fff\u3400-\u4dbf]/g) ?? [];
  const cjkChars = cjkMatches.length;
  const withoutCjk = cleaned.replace(/[\u4e00-\u9fff\u3400-\u4dbf]/g, " ");
  const latinWords = withoutCjk
    .trim()
    .split(/\s+/)
    .filter((w) => /[A-Za-z0-9]/.test(w)).length;

  const minutes = Math.max(1, Math.ceil(cjkChars / 400 + latinWords / 220));
  return {
    minutes,
    words: latinWords + cjkChars,
    cjkChars,
    labelZh: `${minutes}分钟阅读`,
    labelEn: `${minutes} min read`,
  };
}

/**
 * Strips frontmatter, code fences, HTML tags, math delimiters, and link markup
 * for plain-text search indexing, reading time, and clean preview excerpts.
 */
export function stripMarkdownToPlain(markdown: string): string {
  return markdown
    .replace(/^---[\s\S]*?---\s*/m, "")
    .replace(/```[\s\S]*?```/g, " ")
    .replace(/\$\$[\s\S]*?\$\$/g, " [math] ")
    .replace(/\$([^$\n]+)\$/g, " $1 ")
    .replace(/\[\[([^\]|]+)\|([^\]]+)\]\]/g, "$2")
    .replace(/\[\[([^\]]+)\]\]/g, "$1")
    .replace(/!\[([^\]]*)\]\([^)]*\)/g, "$1")
    .replace(/\[([^\]]+)\]\([^)]*\)/g, "$1")
    .replace(/<[^>]+>/g, " ")
    .replace(/^[>\s]*\[![a-zA-Z-]+\][+-]?\s*/gm, "")
    .replace(/^#{1,6}\s+/gm, "")
    .replace(/[*_~`=>|#]+/g, " ")
    .replace(/\s+/g, " ")
    .trim();
}
