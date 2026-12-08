import { defineCollection } from "astro:content";
import { glob } from "astro/loaders";
import { z } from "astro/zod";

const paperRefSchema = z.object({
  title: z.string().min(1),
  authors: z.string().optional(),
  venue: z.string().optional(),
  year: z.number().int().optional(),
  url: z.url().optional(),
});

const baseContentSchema = z.object({
  title: z.string().min(1),
  description: z.string().optional().default(""),
  pubDate: z.coerce.date(),
  updatedDate: z.coerce.date().optional(),
  draft: z.boolean().default(false),
  tags: z.array(z.string()).default([]),
  aliases: z.array(z.string()).default([]),
  lang: z.enum(["zh", "en", "bilingual"]).default("zh"),
  toc: z.boolean().default(true),
  math: z.boolean().default(true),
  showProperties: z.boolean().default(true),
  pinned: z.boolean().default(false),
});

export const collections = {
  blog: defineCollection({
    loader: glob({ pattern: "**/*.{md,mdx}", base: "./src/content/blog" }),
    schema: baseContentSchema.extend({
      category: z
        .enum(["essay", "research", "engineering", "reflection", "tutorial"])
        .default("essay"),
      series: z.string().optional(),
      featured: z.boolean().default(false),
    }),
  }),
  notes: defineCollection({
    loader: glob({ pattern: "**/*.{md,mdx}", base: "./src/content/notes" }),
    schema: baseContentSchema.extend({
      folder: z.string().optional(),
      maturity: z.enum(["seedling", "budding", "evergreen"]).default("budding"),
      paperRef: paperRefSchema.optional(),
    }),
  }),
};
