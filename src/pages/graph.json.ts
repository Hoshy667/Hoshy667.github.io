import type { APIRoute } from "astro";
import { getKnowledgeGraph } from "../lib/markdown/index.ts";

export const GET: APIRoute = async () => {
  const graph = await getKnowledgeGraph();
  return new Response(JSON.stringify(graph), {
    headers: {
      "Content-Type": "application/json; charset=utf-8",
      "Cache-Control": "public, max-age=3600",
    },
  });
};
