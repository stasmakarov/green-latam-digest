import { defineCollection } from 'astro:content';
import { glob } from 'astro/loaders';
import { z } from 'astro/zod';

export const LOCALES = ['es', 'ru', 'en', 'pt'] as const;
export const TOPICS = ['construccion', 'energia', 'politica'] as const;
export const COUNTRIES = ['paraguay', 'brasil', 'argentina', 'chile', 'mexico', 'uruguay', 'colombia'] as const;
export const BLOCKS = ['paraguay', 'region'] as const;

// One file per issue AND language: src/content/issues/<YYYY-MM-DD>/<locale>.md
// An issue exists in a language as soon as <locale>.md is present — no code changes needed.
const issues = defineCollection({
  loader: glob({ pattern: '*/*.md', base: './src/content/issues' }),
  schema: ({ image }) =>
    z.object({
      title: z.string(),
      issue: z.number().int().positive(),
      pubDate: z.coerce.date(),
      locale: z.enum(LOCALES),
      translationKey: z.string().regex(/^\d{4}-\d{2}-\d{2}$/), // = publication date, shared by all languages
      cover: image(),
      countries: z.array(z.enum(COUNTRIES)).default([]),
      topics: z.array(z.enum(TOPICS)).default([]),
      lead: z.string(),
      conclusion: z.string(),
      items: z
        .array(
          z.object({
            title: z.string(),
            body: z.string(),
            sourceUrl: z.string().url(),
            sourceName: z.string(),
            topics: z.array(z.enum(TOPICS)).optional(),
            countries: z.array(z.enum(COUNTRIES)).optional(),
            // Optional section of the issue: "Paraguay" or "Región". Issues without it render one flat list.
            block: z.enum(BLOCKS).optional(),
          }),
        )
        .min(1),
    }),
});

export const collections = { issues };
