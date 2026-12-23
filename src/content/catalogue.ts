// The catalogue cells: 17 FM + 18 WM + 5 products. Names reworked 2026-12-22 at the CTO's request (waste merged, MRF now waste processing plants, PMU, PIU, ICCC, digital attendance, dashboards added); FACTS.md still has the old wording.
// `buyers` is the DRAFT buyer mapping from docs/design/SPEC.md section 0, tagged Confirm. Do not treat it as fact.
import type { BuyerId } from "./home";

export type PillarId = "fm" | "wm" | "te";

export type Cell = {
  slug: string;
  code: string;
  name: string;
  pillar: PillarId;
  buyers: readonly BuyerId[];
  /** Product one-liner (FACTS Pillar 3). */
  note?: string;
  /** Wording on the note still waits on the client. */
  confirm?: boolean;
};

const C: BuyerId = "cities";
const O: BuyerId = "companies";
const U: BuyerId = "campuses";
const H: BuyerId = "homes";

const row = (pillar: PillarId, i: number, name: string, buyers: readonly BuyerId[], extra?: Pick<Cell, "note" | "confirm">): Cell => {
  const code = `${pillar.toUpperCase()} ${String(i).padStart(2, "0")}`;
  return { slug: code.toLowerCase().replace(" ", "-"), code, name, pillar, buyers, ...extra };
};

export const CATALOGUE: readonly Cell[] = [
  row("fm", 1, "Property management", [O]),
  row("fm", 2, "Security and fire safety", [O, U]),
  row("fm", 3, "Housekeeping", [O, U, H]),
  row("fm", 4, "Building maintenance (civil and electrical upkeep)", [O]),
  row("fm", 5, "O&M of electrical and HVAC installations", [O]),
  row("fm", 6, "Infrastructure development", []),
  row("fm", 7, "Guest house management", [U]),
  row("fm", 8, "Horticulture and gardening", [U]),
  row("fm", 9, "Pest control", [U, H]),
  row("fm", 10, "Home services", [H]),
  row("fm", 11, "Solid waste management", [O, U]),
  row("fm", 12, "Digital attendance", [O, U]),
  row("fm", 13, "Smart dashboards", [O, U]),
  row("fm", 14, "Environment, Health and Safety (EHS)", [O, U]),
  row("fm", 15, "Contract management", [O, U]),
  row("fm", 16, "Vendor management", [O, U]),
  row("fm", 17, "Complaint tracking", [O, U, H]),

  row("wm", 1, "Waste management, including smart waste management and zero-waste facility design", [C]),
  row("wm", 2, "Recycling", [C]),
  row("wm", 3, "Waste-to-Art", []),
  row("wm", 4, "Information, Education and Communication", [C]),
  row("wm", 5, "Waste processing plants: setup, O&M and management, including alternative fuel and raw material (AFR)", [C]),
  row("wm", 6, "Technical guidance for IEC, sanitation and solid waste management", [C]),
  row("wm", 7, "Gap analysis and preparedness under Swachh Bharat Mission guidelines", [C]),
  row("wm", 8, "Documentation for ODF++, Water+, Swachh Survekshan, Garbage Free City, Safaimitra Suraksha Challenge", [C]),
  row("wm", 9, "Landfill design and management", [C]),
  row("wm", 10, "Integrated Command and Control Centres (ICCC), setup and O&M", [C]),
  row("wm", 11, "Door-to-door collection and segregation", [C]),
  row("wm", 12, "Mechanised road sweeping", [C]),
  row("wm", 13, "Bulk waste generators", [C]),
  row("wm", 14, "Project Management Units (PMU)", [C]),
  row("wm", 15, "Project Implementation Units (PIU)", [C]),
  row("wm", 16, "Solid waste management", [C]),
  row("wm", 17, "Digital attendance", [C]),
  row("wm", 18, "Smart dashboards: city service, ward ranking and cleanliness", [C]),

  row("te", 1, "Matrix Track 2.0", [C], { note: "Digital monitoring for municipal corporations: a cleanliness score for every ward, with photo proof" }),
  row("te", 2, "Matrix Track", [O, U], { note: "Face-recognition attendance for field crews, classrooms and enterprises" }),
  row("te", 3, "Matrix Estate Management", [O, U], { note: "Runs an estate end to end: guard patrols, requests, access by role down to the room" }),
  row("te", 4, "MRF Management", [C], { note: "Runs a Material Recovery Facility from gate to invoice" }),
  row("te", 5, "Insstanto", [H], { note: "On-demand home cleaning, maid, driver, electrical and security services", confirm: true }), // CONFIRM wording (FACTS)
];

export const PILLAR_GROUPS: readonly { id: PillarId; name: string; unit: string }[] = [
  { id: "fm", name: "Estate Management", unit: "services" },
  { id: "wm", name: "Cleaner Cities", unit: "services" },
  { id: "te", name: "Technology", unit: "products" },
];
