// Shared site strings. All copy from docs/design/SPEC.md §0; facts from docs/FACTS.md.

export type NavItem = { label: string; href: string; disabled?: boolean };

export const NAV: NavItem[] = [
  { label: "Services", href: "/services" },
  { label: "Gallery", href: "/gallery" },
  { label: "About", href: "/about" },
  { label: "Careers", href: "/careers" },
  { label: "Contact", href: "/contact" },
];

export const BRAND = { name: "Human Matrix Group" } as const;

export const CTA = { talk: "Talk to us", services: "See services" } as const;

/** Counter group. One Confirm tag for the whole group (FACTS Numbers). */
export const COUNTERS = {
  items: [
    { value: "282", label: "Projects completed" },
    { value: "1,500", label: "Professionals" },
    { value: "52", label: "Business partners" },
  ],
  confirm: true,
} as const;

export const CONTACT = {
  phone: "09229368110",
  phoneHref: "tel:09229368110",
  email: "info@humanmatrix.co.in",
  emailHref: "mailto:info@humanmatrix.co.in",
  hrEmail: "palkesh@apricitydigital.in", // TEST address; switch to hr@humanmatrix.co.in before launch
  whatsappConfirm: true, // FACTS: WhatsApp on the same number is Confirm
} as const;

export const FOOTER = {
  address: "205-206 Gulab Bagh Colony, Ring Road, Indore (M.P.) 452010",
  addressConfirm: true,
  entity: "Human Matrix Securite",
  entityConfirm: true,
  note: "Draft copy and stand-in photos for layout review. Final copy comes in phase 4, final photos in phase 6. Items tagged Confirm wait on the client.",
} as const;

export const CONFIRM_LABEL = "Confirm";

export type PhotoKey =
  | "CREW" | "FACILITY" | "GUARDS" | "STREET" | "APP" | "CONTROL" | "IDA" | "ITPARK"
  | "GUEST" | "GARDEN" | "UNIVERSITY" | "SHOP" | "PRCA" | "SAMMAN" | "TEAM" | "YELLOW" | "HORSE";

export type PhotoData = { src: string; width: number; height: number; alt: string };

// Dimensions are those written by scripts/prep-images.mjs. Alt text = SPEC §0 "Shows" column only.
export const PHOTOS: Record<PhotoKey, PhotoData> = {
  CREW: { src: "/images/crew2.jpg", width: 1920, height: 1080, alt: "Field crew and officials with brooms and waste bags at a cleanliness drive" },
  FACILITY: { src: "/images/facility.jpg", width: 1600, height: 900, alt: "Aerial view of a waste facility" },
  GUARDS: { src: "/images/guards2.jpg", width: 1280, height: 720, alt: "Security team lined up" },
  STREET: { src: "/images/crew2.jpg", width: 1920, height: 1080, alt: "Field crew and officials with brooms and waste bags at a cleanliness drive" },
  APP: { src: "/images/app2.jpg", width: 1600, height: 900, alt: "Operator at a monitoring desk in the command centre" },
  CONTROL: { src: "/images/control.jpg", width: 1600, height: 1200, alt: "Command centre screens" },
  IDA: { src: "/images/ida.jpg", width: 1600, height: 900, alt: "Office building at night" },
  ITPARK: { src: "/images/itpark.jpg", width: 1600, height: 1063, alt: "IT park building" },
  GUEST: { src: "/images/guest.jpg", width: 1600, height: 1068, alt: "Guest house building" },
  GARDEN: { src: "/images/garden2.jpg", width: 1280, height: 720, alt: "Potted plants on a terrace beside a lake" },
  UNIVERSITY: { src: "/images/university.jpg", width: 1600, height: 1067, alt: "Main building and clock tower of a university campus" },
  SHOP: { src: "/images/shop.jpg", width: 1600, height: 1000, alt: "Counter and seating of a small coffee shop" },
  PRCA: { src: "/images/award1.jpg", width: 1600, height: 1067, alt: "Team on stage receiving a city award" },
  SAMMAN: { src: "/images/award2.jpg", width: 1599, height: 899, alt: "Award ceremony on stage" },
  TEAM: { src: "/images/team2.jpg", width: 1024, height: 768, alt: "Staff group outdoors" },
  YELLOW: { src: "/images/yellow2.jpg", width: 1280, height: 720, alt: "Team in yellow shirts" },
  HORSE: { src: "/images/horse.jpg", width: 1600, height: 900, alt: "Horse sculpture made from waste" },
};

/** Public origin for the sitemap and robots. Hosting is CONFIRM (ROADMAP Q10); set NEXT_PUBLIC_SITE_URL at launch. The fallback is the old site's domain. */
export const SITE_URL = process.env.NEXT_PUBLIC_SITE_URL ?? "https://humanmatrix.co.in";
