// Pillar page copy. Facts from docs/FACTS.md (Pillars 1 to 3); service names come from catalogue.ts so the pages and the hub cannot drift.
import { CATALOGUE, type Cell, type PillarId } from "./catalogue";
import type { PhotoKey } from "./site";

export type PillarPage = {
  slug: string;
  id: PillarId;
  name: string;
  h1: string;
  lead: string;
  photo: PhotoKey;
  title: string;
  description: string;
  /** Groups of catalogue rows by 1-based index. The grouping is ours, not the client's. */
  groups: { heading: string; from: number; to: number }[];
};

export const PILLAR_PAGES: readonly PillarPage[] = [
  {
    slug: "estate-management",
    id: "fm",
    name: "Estate Management",
    h1: "Estates that run well, every day.",
    lead: "Property management, security, housekeeping, maintenance and more, run by a veteran-led team.",
    photo: "GUARDS",
    title: "Estate Management",
    description: "Property management, security and fire safety, housekeeping, building maintenance and more, from Human Matrix Group.",
    groups: [
      { heading: "Running the estate", from: 1, to: 10 },
      { heading: "Control and oversight", from: 11, to: 17 },
    ],
  },
  {
    slug: "clean-city-operations",
    id: "wm",
    name: "Clean City Operations",
    h1: "Cleaner cities, from collection to command centre.",
    lead: "Waste management consultancy and operations for municipal bodies, including work under Swachh Bharat Mission guidelines.",
    photo: "STREET",
    title: "Clean City Operations",
    description: "Waste management consultancy and operations for cities: collection, recycling, processing plants, command centres and Swachh Survekshan documentation.",
    groups: [
      { heading: "Operations and programmes", from: 1, to: 5 },
      { heading: "Consultancy and guidance", from: 6, to: 13 },
      { heading: "Delivery and digital", from: 14, to: 18 },
    ],
  },
  {
    slug: "technology",
    id: "te",
    name: "Technology",
    h1: "Software built for the work we do.",
    lead: "Five products from Apricity Digital Labs, our technology subsidiary, for waste management and facilities.",
    photo: "APP",
    title: "Technology",
    description: "Matrix Track 2.0, Matrix Track, Matrix Estate Management, MRF Management and Insstanto, from Apricity Digital Labs.",
    groups: [{ heading: "Products", from: 1, to: 5 }],
  },
];

export const PILLAR_BY_SLUG: Record<string, PillarPage> = Object.fromEntries(PILLAR_PAGES.map((p) => [p.slug, p]));

export const rowsOf = (p: PillarPage): Cell[] => CATALOGUE.filter((c) => c.pillar === p.id);

/** Waste-to-Art: FACTS gives only the description and the two old-site examples; context and photos are pending from the client. */
export const WASTE_TO_ART = {
  heading: "Waste-to-Art",
  text: "Public artworks made from collected waste. Examples from our work include a horse in a garden and a portrait of Mahatma Gandhi.",
  more: "See more in the gallery",
  photo: "HORSE" as PhotoKey,
} as const;

export const APRICITY = { name: "Apricity Digital Labs", text: "A subsidiary of Human Matrix Group. It builds software for waste management and facilities, and also builds websites and apps." } as const;
