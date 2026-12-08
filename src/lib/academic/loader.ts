import yaml from "js-yaml";
import type { z } from "astro/zod";
import type {
  AcademicLoaderContract,
  ExperienceData,
  NavigationData,
  NewsData,
  ProfileData,
  Publication,
  PublicationsData,
  ResearchData,
  VenueType,
} from "../../types/academic.ts";
import {
  experienceDataSchema,
  navigationDataSchema,
  newsDataSchema,
  profileDataSchema,
  publicationsDataSchema,
  researchDataSchema,
} from "./schema.ts";

// Vite static ?raw imports inline YAML at build time, avoiding colon-in-path
// and SSR chunk-relocation fs issues on macOS workspaces.
import navigationRaw from "../../data/navigation.yaml?raw";
import profileRaw from "../../data/profile.yaml?raw";
import researchRaw from "../../data/research.yaml?raw";
import publicationsRaw from "../../data/publications.yaml?raw";
import newsRaw from "../../data/news.yaml?raw";
import experienceRaw from "../../data/experience.yaml?raw";

function parseYamlFile<T>(
  raw: string,
  schema: z.ZodType<T>,
  fileName: string,
): T {
  let parsed: unknown;
  try {
    parsed = yaml.load(raw);
  } catch (err) {
    const message = err instanceof Error ? err.message : String(err);
    throw new Error(`[academic/loader] Failed to parse ${fileName}: ${message}`);
  }

  const result = schema.safeParse(parsed);
  if (!result.success) {
    const details = result.error.issues
      .map((issue) => `${issue.path.join(".") || "(root)"}: ${issue.message}`)
      .join("; ");
    throw new Error(
      `[academic/loader] Invalid schema in ${fileName}: ${details}`,
    );
  }
  return result.data;
}

let cachedNavigation: NavigationData | null = null;
let cachedProfile: ProfileData | null = null;
let cachedResearch: ResearchData | null = null;
let cachedPublications: PublicationsData | null = null;
let cachedNews: NewsData | null = null;
let cachedExperience: ExperienceData | null = null;

export function getNavigationData(): NavigationData {
  if (!cachedNavigation) {
    cachedNavigation = parseYamlFile(
      navigationRaw,
      navigationDataSchema,
      "src/data/navigation.yaml",
    );
  }
  return cachedNavigation;
}

export function getProfileData(): ProfileData {
  if (!cachedProfile) {
    cachedProfile = parseYamlFile(
      profileRaw,
      profileDataSchema,
      "src/data/profile.yaml",
    );
  }
  return cachedProfile;
}

export function getResearchData(): ResearchData {
  if (!cachedResearch) {
    cachedResearch = parseYamlFile(
      researchRaw,
      researchDataSchema,
      "src/data/research.yaml",
    );
  }
  return cachedResearch;
}

export function getPublicationsData(): PublicationsData {
  if (!cachedPublications) {
    const data = parseYamlFile(
      publicationsRaw,
      publicationsDataSchema,
      "src/data/publications.yaml",
    );
    cachedPublications = {
      ...data,
      publications: [...data.publications].sort((a, b) => {
        if (b.year !== a.year) return b.year - a.year;
        return (b.month ?? 0) - (a.month ?? 0);
      }),
    };
  }
  return cachedPublications;
}

export function getNewsData(): NewsData {
  if (!cachedNews) {
    const data = parseYamlFile(
      newsRaw,
      newsDataSchema,
      "src/data/news.yaml",
    );
    cachedNews = {
      items: [...data.items].sort((a, b) => b.date.localeCompare(a.date)),
    };
  }
  return cachedNews;
}

export function getExperienceData(): ExperienceData {
  if (!cachedExperience) {
    cachedExperience = parseYamlFile(
      experienceRaw,
      experienceDataSchema,
      "src/data/experience.yaml",
    );
  }
  return cachedExperience;
}

export function getSelectedPublications(): Publication[] {
  return getPublicationsData().publications.filter((pub) => pub.selected);
}

export function getPublicationYears(publications?: Publication[]): number[] {
  const list = publications ?? getPublicationsData().publications;
  return Array.from(new Set(list.map((p) => p.year))).sort((a, b) => b - a);
}

export function getPublicationVenueTypes(
  publications?: Publication[],
): VenueType[] {
  const order: VenueType[] = [
    "conference",
    "journal",
    "preprint",
    "workshop",
    "thesis",
  ];
  const present = new Set(
    (publications ?? getPublicationsData().publications).map((p) => p.venueType),
  );
  return order.filter((vt) => present.has(vt));
}

export function getPublicationTopics(publications?: Publication[]): string[] {
  const list = publications ?? getPublicationsData().publications;
  const counts = new Map<string, number>();
  for (const pub of list) {
    for (const tag of pub.tags) {
      counts.set(tag, (counts.get(tag) ?? 0) + 1);
    }
  }
  return Array.from(counts.entries())
    .sort((a, b) => b[1] - a[1] || a[0].localeCompare(b[0]))
    .map(([tag]) => tag);
}

export function toTagSlug(tag: string): string {
  return tag.trim().toLowerCase().replace(/\s+/g, "-");
}

function escapeHtml(raw: string): string {
  return raw
    .replaceAll("&", "&amp;")
    .replaceAll("<", "&lt;")
    .replaceAll(">", "&gt;")
    .replaceAll('"', "&quot;")
    .replaceAll("'", "&#39;");
}

function sanitizeHref(raw: string): string | null {
  const trimmed = raw.trim();
  if (
    trimmed.startsWith("https://") ||
    trimmed.startsWith("http://") ||
    (trimmed.startsWith("/") && !trimmed.startsWith("//")) ||
    trimmed.startsWith("#") ||
    trimmed.startsWith("mailto:")
  ) {
    return trimmed;
  }
  return null;
}

/**
 * Renders safe inline Markdown (`[label](url)`, `**bold**`, `*italic*`, `` `code` ``)
 * for short prose fields in `profile.yaml` and `news.yaml`.
 */
export function renderInlineMarkdown(input: string): string {
  const tokens: string[] = [];
  const stash = (html: string): string => {
    const idx = tokens.length;
    tokens.push(html);
    return `\u0000T${idx}\u0000`;
  };

  let out = escapeHtml(input);

  // Inline code first so markdown chars inside backticks stay literal.
  out = out.replace(/`([^`]+)`/g, (_match, code: string) =>
    stash(`<code>${code}</code>`),
  );

  // Inline links: [label](href)
  out = out.replace(
    /\[([^\]]+)\]\(([^)]+)\)/g,
    (_match, label: string, rawHref: string) => {
      const safe = sanitizeHref(rawHref);
      if (!safe) return label;
      const isExternal =
        safe.startsWith("https://") || safe.startsWith("http://");
      if (isExternal) {
        return stash(
          `<a href="${safe}" class="external" target="_blank" rel="noopener noreferrer">${label}</a>`,
        );
      }
      return stash(`<a href="${safe}" class="internal">${label}</a>`);
    },
  );

  // Bold and italic
  out = out.replace(/\*\*([^*]+)\*\*/g, "<strong>$1</strong>");
  out = out.replace(/(?<!\*)\*([^*]+)\*(?!\*)/g, "<em>$1</em>");

  // Restore stashed HTML tokens
  out = out.replace(/\u0000T(\d+)\u0000/g, (_m, idx: string) => {
    return tokens[Number(idx)] ?? "";
  });

  return out;
}

// Compile-time check enforcing full conformance with frozen AcademicLoaderContract.
const _contractGuard: AcademicLoaderContract = {
  getNavigationData,
  getProfileData,
  getResearchData,
  getPublicationsData,
  getNewsData,
  getExperienceData,
};
void _contractGuard;
