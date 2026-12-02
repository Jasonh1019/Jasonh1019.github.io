import { defineCollection, z } from 'astro:content';
import { glob } from 'astro/loaders';

/**
 * One file per project in src/content/projects/<slug>.mdx.
 * The home page, /projects/ and /projects/<slug>/ all render from this data.
 */
const projects = defineCollection({
  loader: glob({ pattern: '**/*.mdx', base: './src/content/projects' }),
  schema: z.object({
    title: z.string(),
    tagline: z.string(),
    /** flagship → cinematic chapter on home (max 3) · featured → bento tile · archive → /projects/ only */
    tier: z.enum(['flagship', 'featured', 'archive']),
    order: z.number(),
    /** One or more status labels; each becomes a pill. */
    status: z.array(z.string()).min(1),
    statusNote: z.string().optional(),
    /** Filter categories on /projects/: Software · Hardware · ML/Data · Web · iOS */
    kind: z.array(z.enum(['Software', 'Hardware', 'ML/Data', 'Web', 'iOS'])).min(1),
    stack: z.array(z.string()).default([]),
    links: z.array(z.object({ label: z.string(), href: z.string() })).default([]),
    /** Lines for the home "Not demos. Things I use." list. Lower rank = higher on the list. */
    proof: z
      .array(z.object({ headline: z.string(), detail: z.string(), rank: z.number().default(50) }))
      .default([]),
    tile: z
      .object({
        size: z.enum(['L', 'W', 'M']),
        visual: z.string(),
        theme: z.enum(['light', 'dark']).default('light'),
        /** Short "kind" text for the tile meta line, e.g. "Web app · PWA". */
        meta: z.string(),
        desc: z.string().optional(),
      })
      .optional(),
    chapter: z
      .object({
        component: z.enum(['ClaudeBuddyChapter', 'SaysoChapter', 'SayWhereChapter']),
        theme: z.enum(['light', 'dark']),
        navLabel: z.string(),
      })
      .optional(),
    // ---- Case study ----
    role: z.string().default('Solo — design, code, hardware, testing'),
    period: z.string().optional(),
    problem: z.string().optional(),
    insight: z.string().optional(),
    numbers: z.array(z.object({ value: z.string(), label: z.string() })).default([]),
    built: z.array(z.string()).default([]),
    how: z.array(z.object({ title: z.string(), sub: z.string().optional() })).default([]),
    decisions: z.array(z.object({ title: z.string(), body: z.string() })).default([]),
    next: z.array(z.string()).default([]),
    /** For projects that are still ideas or early: what it should become … */
    vision: z.array(z.string()).default([]),
    /** … and a concept preview of the finished thing (a CSS mock-up, clearly labelled). */
    preview: z.object({ visual: z.string(), caption: z.string() }).optional(),
    /** A real photo for cards and the page header (path under public/). */
    cover: z.object({ src: z.string(), alt: z.string() }).optional(),
    gallery: z
      .array(z.object({ src: z.string(), alt: z.string(), caption: z.string().optional() }))
      .default([]),
  }),
});

export const collections = { projects };
