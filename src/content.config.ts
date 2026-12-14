import { defineCollection } from 'astro:content';
import { glob } from 'astro/loaders';
import { z } from 'astro/zod';

const projects = defineCollection({
  loader: glob({ base: './src/content/projects', pattern: '**/*.md' }),
  schema: z.object({
    title: z.string(),
    description: z.string(),
    year: z.coerce.number().int().optional(),
    coverImage: z.string().optional(),
    coverAlt: z.string().optional(),
    gallery: z.array(z.object({ image: z.string(), alt: z.string().optional() })).default([]),
    categories: z.array(z.string()).default([]),
    featured: z.boolean().default(false),
    order: z.coerce.number().int().default(100),
    status: z.string().default('تصوّر افتتاحي'),
  }),
});

const blog = defineCollection({
  loader: glob({ base: './src/content/blog', pattern: '**/*.md' }),
  schema: z.object({
    title: z.string(),
    description: z.string(),
    pubDate: z.coerce.date(),
    updatedDate: z.coerce.date().optional(),
    coverImage: z.string().optional(),
    coverAlt: z.string().optional(),
    categories: z.array(z.string()).default([]),
  }),
});

const categories = defineCollection({
  loader: glob({ base: './src/content/categories', pattern: '**/*.md' }),
  schema: z.object({
    title: z.string(),
    description: z.string(),
    order: z.coerce.number().int().default(100),
  }),
});

const pages = defineCollection({
  loader: glob({ base: './src/content/pages', pattern: '**/*.md' }),
  schema: z.object({
    title: z.string(),
    description: z.string(),
    eyebrow: z.string().optional(),
    lead: z.string().optional(),
    projectsCtaLabel: z.string().optional(),
    aboutCtaLabel: z.string().optional(),
    projectsSectionTitle: z.string().optional(),
    projectsSectionLink: z.string().optional(),
    projectsEmptyMessage: z.string().optional(),
    blogSectionTitle: z.string().optional(),
    blogSectionLink: z.string().optional(),
    blogEmptyMessage: z.string().optional(),
    allItemsLabel: z.string().optional(),
    categoriesLabel: z.string().optional(),
    emptyMessage: z.string().optional(),
  }),
});

export const collections = { projects, blog, categories, pages };
