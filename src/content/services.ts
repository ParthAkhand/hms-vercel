// Services page copy. Strings verbatim from docs/design/SPEC.md section 0; facts from docs/FACTS.md.
import { CATALOGUE, type Cell } from "./catalogue";
import { SERVE, type BuyerId } from "./home";
import type { PhotoKey } from "./site";

/** Phase 5 rule: placeholders (You ask / We deliver pairs, engagement steps) must not ship unconfirmed. Set false to drop them. */
export const SHOW_PLACEHOLDERS = true;

export const SERVICES_HERO = {
  h1: "What we can do for someone like you.",
  lead: "Estate management, cleaner cities and technology under one roof. Choose who you are.",
} as const;

export const BAR = { label: "Who are you?", all: "All" } as const;

const PHOTO: Record<BuyerId, PhotoKey> = { cities: "IDA", companies: "ITPARK", campuses: "UNIVERSITY", homes: "SHOP" };

const applies = (id: BuyerId, product: boolean): Cell[] =>
  CATALOGUE.filter((c) => (c.pillar === "te") === product && c.buyers.includes(id));

/** Ask in the buyer's voice, deliver in catalogue / FACTS wording only. Pairing is a draft (Confirm). */
const PAIRS: Record<BuyerId, readonly { ask: string; deliver: string }[]> = {
  cities: [
    { ask: "Show me how clean every ward really is.", deliver: "Matrix Track 2.0: a cleanliness score for every ward, with photo proof." },
    { ask: "Run waste collection from the doorstep to the plant.", deliver: "Door-to-door collection and segregation, and waste processing plants: setup, O&M and management." },
  ],
  companies: [
    { ask: "Run our offices and keep them safe.", deliver: "Property management, security and fire safety, housekeeping and building maintenance." },
    { ask: "Tell me who is on site today.", deliver: "Matrix Track: face-recognition attendance for field crews, classrooms and enterprises." },
  ],
  campuses: [
    { ask: "Keep our campus clean, green and safe.", deliver: "Housekeeping, horticulture and gardening, pest control, security and fire safety." },
    { ask: "Let me see the whole estate in one place.", deliver: "Matrix Estate Management: guard patrols, requests, access by role down to the room." },
  ],
  homes: [
    { ask: "Send someone to clean, cook or drive, today.", deliver: "Insstanto: on-demand home cleaning, maid, driver, electrical and security services." },
    { ask: "Keep the place clean and free of pests.", deliver: "Housekeeping and pest control, with complaint tracking." },
  ],
};

/** Draft mapping (Confirm). Services and products are derived from catalogue.ts so the two views cannot drift. */
export const BUYERS = SERVE.buyers.map((b) => ({
  ...b,
  photo: PHOTO[b.id],
  pairs: PAIRS[b.id],
  services: applies(b.id, false).map((c) => c.name),
  products: applies(b.id, true).map((c) => c.name),
}));

export const PARTS = {
  who: "Who it is for",
  pairs: "You ask, we deliver",
  ask: "You ask",
  deliver: "We deliver",
  services: "Services that apply",
  products: "Products",
} as const;

export const CATALOGUE_COPY = {
  heading: "All services",
} as const;

export const HOW = {
  heading: "How we work",
  steps: [
    { title: "Tell us what you need", text: "A short call or visit to understand your site, city or campus." },
    { title: "We set it up", text: "The right team and systems, in place for your services." },
    { title: "We run it and report", text: "Day-to-day delivery, with records you can check." },
  ],
} as const;

export const SERVICES_PROOF = { heading: "Clients and cities", cities: "Cities" } as const;
