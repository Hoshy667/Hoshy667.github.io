import { defineConfig, passthroughImageService } from "astro/config";
import mdx from "@astrojs/mdx";
import sitemap from "@astrojs/sitemap";
import remarkMath from "remark-math";
import rehypeKatex from "rehype-katex";
import rehypeSlug from "rehype-slug";
import rehypeAutolinkHeadings from "rehype-autolink-headings";
import { remarkCallouts } from "./src/lib/markdown/remark-callouts.ts";
import { remarkReadingTime } from "./src/lib/markdown/remark-reading-time.ts";
import { remarkWikilinks } from "./src/lib/markdown/remark-wikilinks.ts";

const siteUrl = process.env.SITE_URL || "https://hoshy667.github.io";

export default defineConfig({
  site: siteUrl,
  output: "static",
  integrations: [mdx(), sitemap()],
  image: {
    // Avoids loading native sharp .node addon (blocked by macOS Hardened Runtime on cua_node).
    service: passthroughImageService(),
  },
  server: {
    host: "127.0.0.1",
    port: 4321,
  },
  vite: {
    server: {
      fs: {
        // Required on macOS when the workspace folder name contains a colon (":")
        // (vitejs/vite#23620). Bound strictly to 127.0.0.1 in dev; static build is unaffected.
        strict: false,
      },
    },
  },
  markdown: {
    syntaxHighlight: "shiki",
    shikiConfig: {
      themes: {
        light: "github-light",
        dark: "github-dark",
      },
      defaultColor: false,
      wrap: false,
    },
    remarkPlugins: [
      remarkMath,
      remarkCallouts,
      remarkReadingTime,
      remarkWikilinks,
    ],
    rehypePlugins: [
      [
        rehypeKatex,
        {
          strict: false,
          trust: true,
          macros: {
            "\\R": "\\mathbb{R}",
            "\\N": "\\mathbb{N}",
            "\\Z": "\\mathbb{Z}",
            "\\E": "\\mathbb{E}",
            "\\P": "\\mathbb{P}",
            "\\Var": "\\operatorname{Var}",
            "\\Cov": "\\operatorname{Cov}",
            "\\KL": "D_{\\mathrm{KL}}",
            "\\argmin": "\\operatorname*{arg\\,min}",
            "\\argmax": "\\operatorname*{arg\\,max}",
            "\\norm": "\\left\\|#1\\right\\|",
          },
        },
      ],
      rehypeSlug,
      [
        rehypeAutolinkHeadings,
        {
          behavior: "append",
          properties: {
            className: ["heading-anchor"],
            ariaHidden: "true",
            tabIndex: -1,
          },
          content: {
            type: "text",
            value: "#",
          },
        },
      ],
    ],
  },
});
