import type { APIContext } from "astro";
import { buildRssResponse } from "./rss.xml.ts";

/**
 * Quartz-compatible RSS 2.0 endpoint (`/index.xml`), mirroring `kinnari-notes.vercel.app`.
 */
export async function GET(context: APIContext) {
  return buildRssResponse(context);
}
