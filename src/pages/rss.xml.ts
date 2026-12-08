import rss from "@astrojs/rss";
import type { APIContext } from "astro";
import { getAllWriting } from "../lib/markdown/index.ts";
import { getNavigationData } from "../lib/academic/loader.ts";

export async function buildRssResponse(context: APIContext) {
  const nav = getNavigationData();
  const writing = await getAllWriting();
  const site = context.site ?? new URL(nav.baseUrl || "https://example.com");

  return rss({
    title: nav.siteTitle,
    description: nav.siteSubtitle || `${nav.siteTitle} — Blog & Thinking Notes`,
    site,
    items: writing.slice(0, 30).map((item) => ({
      title: item.title,
      pubDate: item.pubDate,
      description: item.description || item.title,
      link: item.href,
      categories: item.tags,
    })),
    customData: `<language>${nav.locale || "zh-CN"}</language>`,
  });
}

export async function GET(context: APIContext) {
  return buildRssResponse(context);
}
