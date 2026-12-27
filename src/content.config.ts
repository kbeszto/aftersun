import { defineCollection } from 'astro:content';
import { z } from 'astro/zod';
import { glob } from 'astro/loaders';

/**
 * A key left blank in frontmatter (`summary:` with nothing after it) parses as
 * YAML null, which a plain `.optional()` rejects. These treat blank as "not
 * set", so you can leave a field empty while you decide what goes in it.
 */
const blankAsUnset = <T extends z.ZodType>(schema: T) =>
  z.preprocess((v) => (v === null || v === '' ? undefined : v), schema);

const optionalText = () => blankAsUnset(z.string().optional());
const optionalNumber = () => blankAsUnset(z.number().optional());

/**
 * Fields every entry has, in every section.
 *
 * `title` and `date` are required; everything else is optional, so you can
 * write a two-line thought without filling out a form.
 */
const base = {
  title: z.string(),
  /** YYYY-MM-DD in frontmatter. */
  date: z.coerce.date(),
  /** One-line teaser shown in lists and RSS. Falls back to nothing. */
  summary: optionalText(),
  tags: z.array(z.string()).default([]),
  /** Set `draft: true` to keep it out of the built site. */
  draft: z.boolean().default(false),
};

/** A 0–5 rating, halves allowed: 3.5 is fine. */
const rating = blankAsUnset(z.number().min(0).max(5).optional());

/** Points the loader at src/content/<dir>/**.md(x) */
const md = (dir: string) => glob({ pattern: '**/*.{md,mdx}', base: `./src/content/${dir}` });

const thoughts = defineCollection({
  loader: md('thoughts'),
  schema: z.object({ ...base }),
});

const films = defineCollection({
  loader: md('films'),
  schema: z.object({
    ...base,
    /** Release year of the film. */
    year: optionalNumber(),
    director: optionalText(),
    rating,
    rewatch: z.boolean().default(false),
  }),
});

const tv = defineCollection({
  loader: md('tv'),
  schema: z.object({
    ...base,
    year: optionalNumber(),
    creator: optionalText(),
    /** e.g. "Season 2" or "S1–S3" */
    season: optionalText(),
    rating,
    status: z.enum(['watching', 'finished', 'abandoned']).optional(),
  }),
});

const music = defineCollection({
  loader: md('music'),
  schema: z.object({
    ...base,
    artist: optionalText(),
    year: optionalNumber(),
    rating,
    /** e.g. "LP", "streaming", "cassette" */
    format: optionalText(),
  }),
});

const photos = defineCollection({
  loader: md('photos'),
  /**
   * Photo files live next to the .md file that uses them and are referenced
   * relatively (e.g. `./roll-01.jpg`). Astro then optimizes them and emits
   * responsive sizes — drop a 6MB phone JPEG in and it handles the rest.
   */
  schema: ({ image }) =>
    z.object({
      ...base,
      location: optionalText(),
      images: z
        .array(
          z.object({
            src: image(),
            alt: z.string(),
            caption: optionalText(),
          }),
        )
        .default([]),
    }),
});

export const collections = { thoughts, films, tv, music, photos };
