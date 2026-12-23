// Home copy. Strings verbatim from docs/design/SPEC.md section 0 (draft copy table). Facts: docs/FACTS.md.
export type Pillar = { name: string; href: string; count: string; line: string; items: string[]; photo: "GUARDS" | "STREET" | "APP" };

export const PROOF = { heading: "Trusted by cities, institutions and businesses" } as const;

export const PILLARS = {
  heading: "Three pillars",
  items: [
    { name: "Estate Management", href: "/services/estate-management", count: "17 services", line: "Property management, security, building maintenance and more.", photo: "GUARDS", items: ["Property management", "Security and fire safety", "Housekeeping", "Building maintenance", "Solid waste management", "Smart dashboards"] },
    { name: "Cleaner Cities", href: "/services/clean-city-operations", count: "18 services", line: "Waste management, recycling, waste processing plants and more.", photo: "STREET", items: ["Integrated Command and Control Centres (ICCC)", "Solid waste management", "Smart dashboards", "Waste processing plants", "Door-to-door collection", "PMU and PIU"] },
    { name: "Technology", href: "/services/technology", count: "5 products", line: "Software for dashboards, attendance, estates and plants.", photo: "APP", items: ["Matrix Track 2.0", "Matrix Track", "Matrix Estate Management", "MRF Management", "Insstanto"] },
  ] satisfies Pillar[],
} as const;

export type BuyerId = "cities" | "companies" | "campuses" | "homes";

export const SERVE = {
  heading: "Who we serve",
  buyers: [
    { id: "cities", name: "Cities & government", who: "Municipal corporations, development authorities and cantonment boards" },
    { id: "companies", name: "Large companies & MNCs", who: "Banks, data centres and IT companies" },
    { id: "campuses", name: "Campuses, hospitals & institutions", who: "Schools and hospitals" },
    { id: "homes", name: "Small businesses & homes", who: "Home services, pest control and housekeeping" },
  ] satisfies { id: BuyerId; name: string; who: string }[],
} as const;

export const RECOGNITION = { heading: "Recognition" } as const;

export const CAREERS = {
  heading: "Careers",
  text: "Roles have been listed in Indore, Rajasthan, Nagpur and Jaipur",
  confirm: true, // FACTS Careers: which roles are still open is CONFIRM
  action: "See careers",
} as const;

export const CLOSING = { heading: "Talk to us" } as const;
