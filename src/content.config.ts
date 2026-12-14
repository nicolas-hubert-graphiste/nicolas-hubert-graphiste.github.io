import { defineCollection, reference } from "astro:content";
import { glob } from "astro/loaders";
import { z } from "astro/zod";

const CATEGORIES = ["edition", "signaletique", "identite", "archives"] as const;

const url = z.url();
const optionalText = z.string().optional();

/**
 * The CMS can save an empty optional field as "" (or null). Treat those as
 * "not set" so they never fail validation or turn into 0.
 */
const unset = (value: unknown) =>
  value === "" || value === null ? undefined : value;
const optionalUrl = z.preprocess(unset, url.optional());
const optionalInt = z.preprocess(
  unset,
  z.coerce.number().int().positive().optional()
);
const orderInt = z.preprocess(unset, z.coerce.number().int().default(0));

/** Mirrors public/admin/config.yml – keep the two in sync. */
const mediaItem = z.object({
  src: url,
  poster: optionalUrl,
  width: optionalInt,
  height: optionalInt,
  caption: optionalText,
  caption_en: optionalText,
  layout: z.enum(["full", "half"]).default("full"),
  /** Shown in the projects grid; see coverOf() in lib/projects.ts. */
  cover: z.preprocess(unset, z.boolean().default(false)),
});

const projets = defineCollection({
  loader: glob({ pattern: "*.md", base: "./src/content/projets" }),
  schema: z.object({
    title: z.string(),
    title_en: optionalText,
    client: reference("clients"),
    categories: z.array(z.enum(CATEGORIES)).min(1),
    // Edited as text in the CMS (see config.yml); stored or coerced to a number.
    year: optionalInt,
    /**
     * Ids of `graphistes` entries, shown under Client / Année. Plain strings
     * rather than references, so an id left without an entry only drops that
     * name instead of failing the build. (The CMS removes the id from every
     * project itself when a graphiste is deleted there.)
     */
    designers: z.preprocess(unset, z.array(z.string()).default([])),
    media: z.array(mediaItem).default([]),
    related: z.array(reference("projets")).default([]),
    /** Lines shown under Client / Année, e.g. "Format : 21 x 30 cm, relié". */
    credits: optionalText,
    credits_en: optionalText,
    body_en: optionalText,
    /**
     * Above 0: the project's place at the top of its section indexes, ahead
     * of the year order. 0: no number. See sortProjects() in lib/projects.ts.
     */
    order: orderInt,
    draft: z.boolean().default(false),
  }),
});

const clients = defineCollection({
  loader: glob({ pattern: "*.yml", base: "./src/content/clients" }),
  schema: z.object({
    short: z.string(),
    short_en: optionalText,
    full: z.string(),
    full_en: optionalText,
    order: orderInt,
  }),
});

/** The people a project can credit as "Graphistes"; the file name is the id. */
const graphistes = defineCollection({
  loader: glob({ pattern: "*.yml", base: "./src/content/graphistes" }),
  schema: z.object({
    name: z.string(),
    /** Position in the line, 1 first; entries without one come last. */
    order: optionalInt,
  }),
});

const home = defineCollection({
  loader: glob({ pattern: "home.yml", base: "./src/content" }),
  schema: z.object({
    slides: z
      .array(
        z.object({
          image: url,
          width: optionalInt,
          height: optionalInt,
          projet: reference("projets"),
          navColor: z.enum(["black", "white"]).default("white"),
        })
      )
      .default([]),
  }),
});

/** A list of names, with an optional sub-heading ("Designers :"). */
const namedList = z.object({
  heading: optionalText,
  heading_en: optionalText,
  names: z.string(),
});

const infos = defineCollection({
  loader: glob({ pattern: "infos.yml", base: "./src/content" }),
  schema: z.object({
    studio: z.string(),
    studio_en: optionalText,
    /** "Équipe :" block under the studio text; hidden while it has no names. */
    team: z.preprocess(
      unset,
      z
        .object({
          heading: optionalText,
          heading_en: optionalText,
          names: optionalText,
        })
        .optional()
    ),
    collaborations: z.array(namedList).default([]),
    clients: z.array(namedList).default([]),
  }),
});

const contact = defineCollection({
  loader: glob({ pattern: "contact.yml", base: "./src/content" }),
  schema: z.object({
    address: z.string(),
    phone: optionalText,
    email: optionalText,
    bookRequest: z
      .object({
        label: z.string(),
        label_en: optionalText,
        emails: z.array(z.string()).default([]),
      })
      .optional(),
    instagram: optionalUrl,
    credit: optionalText,
    credit_en: optionalText,
  }),
});

export const collections = {
  projets,
  clients,
  graphistes,
  home,
  infos,
  contact,
};
