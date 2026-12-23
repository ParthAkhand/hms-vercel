// Careers data. Seed = the 13 roles on the old site (ORIGINAL-SITE-ANALYSIS.md section 3). Which are open is CONFIRM
// (FACTS Careers). Function and experience band are our grouping, not the client's. Add a role or a city here, no other code changes.
import { CITIES } from "./cities";

export const FUNCTIONS = ["Estate Management", "Cleaner Cities", "Technology", "Operations", "Corporate"] as const;
export const EXPERIENCE = ["Fresher", "1 to 3 years", "3 to 5 years", "5 to 10 years", "10+ years"] as const;
/** Placeholder until the CTO sends the real list: the cities on the home map. */
export const LOCATIONS: readonly string[] = CITIES.map((c) => c.name).sort();

export type Role = {
  slug: string;
  title: string;
  /** null = the old site gave no location. */
  city: string | null;
  fn: (typeof FUNCTIONS)[number];
  /** Experience bands the role suits (read from its requirements). Empty = any, used for open applications. */
  exp: readonly (typeof EXPERIENCE)[number][];
  /** Open application for a field of work, not a posted vacancy. */
  open?: true;
  requirements: string[];
};

const r = (title: string, city: string | null, fn: Role["fn"], exp: Role["exp"], requirements: string[]): Role => ({
  slug: title.toLowerCase().replace(/[^a-z0-9]+/g, "-").replace(/^-|-$/g, ""),
  title, city, fn, exp, requirements,
});

export const ROLES: Role[] = [
  r("Sr. Business Development Executive", "Indore", "Corporate", ["3 to 5 years"], ["Master's degree in management, marketing or sales"]),
  r("Business Development Manager", "Indore", "Corporate", ["3 to 5 years"], ["Master's degree", "3 to 4 years of experience"]),
  r("Graphic Designer", "Indore", "Corporate", ["Fresher", "1 to 3 years"], ["1 to 2 years of experience; freshers can apply", "Immediate joiners preferred"]),
  r("Dispatch/Transport Supervisor", "Indore", "Operations", ["1 to 3 years", "3 to 5 years"], ["Bachelor's degree", "2 to 4 years of experience in logistics"]),
  r("Project Head", "Jaipur", "Cleaner Cities", ["3 to 5 years"], ["B.E. in Environmental or Civil engineering", "3 years of experience in the urban sector"]),
  r("Sales & Marketing", "Indore", "Corporate", ["Fresher"], ["Graduate"]),
  r("Asst. Project Manager", null, "Cleaner Cities", ["1 to 3 years"], ["B.Tech, BCA, B.Sc. in CS, IT or ECE", "2 years of experience in door-to-door collection or SBM projects"]),
  r("Supervisors", null, "Operations", ["1 to 3 years"], ["Graduate", "2 years of experience in a control room or command centre"]),
  r("HR Executive", "Indore", "Corporate", ["Fresher"], ["Degree in HR", "Freshers can apply"]),
  r("IEC Expert", "Nagpur", "Cleaner Cities", ["1 to 3 years"], ["Marathi speaking", "2 to 3 years of IEC experience in SBM"]),
  r("Accountant", "Indore", "Corporate", ["Fresher"], ["B.Com or BBA in finance"]),
  r("Zone Incharge", "Indore", "Operations", ["3 to 5 years"], []),
  r("Data Entry Operator", "Jaipur", "Operations", ["Fresher"], ["Graduate with PGDCA or RSCIT"]),
];

// Fields of work from FACTS (12 estate services, waste services, Apricity products). Open applications, not vacancies: CONFIRM.
const field = (title: string, fn: Role["fn"]): Role => ({ ...r(title, null, fn, [], []), open: true });
ROLES.push(
  ...["Property management", "Security", "Building maintenance, civil and electrical", "Infrastructure development", "Fire safety", "Guest house management", "Electrical installations O&M", "Housekeeping", "Home services", "Pest control", "HVAC O&M", "Horticulture and gardening"].map((t) => field(t, "Estate Management")),
  ...["Waste management", "Recycling", "Waste processing plants", "Door-to-door collection and segregation", "Mechanised road sweeping", "Landfill management", "Command and control centre (ICCC)", "Project management units (PMU)", "Project implementation units (PIU)", "Digital attendance", "Smart dashboards"].map((t) => field(t, "Cleaner Cities")),
  ...["Software development", "Mobile apps", "Data and AI", "Implementation and support"].map((t) => field(t, "Technology")),
);

export const ROLE_BY_SLUG = Object.fromEntries(ROLES.map((x) => [x.slug, x]));

export const CAREERS_COPY = {
  h1: "Build cleaner cities and better-run estates with us",
  lead: "Find a role by keyword or city. Nothing that fits? Send us your profile anyway.",
  confirm: "Open roles are being confirmed with the team.",
  interest: "Send us your profile",
  interestLead: "No role matches yet? Tell us where you would like to work and what you do. We will write when something fits.",
  // Values: FACTS Values. Veteran line: FACTS (Intensity drawn from Indian Army veteran leadership).
  values: [
    { name: "Integrity", line: "Timely delivery of what has been promised." },
    { name: "Intensity", line: "Drawn from the leadership of Indian Army veterans." },
    { name: "Intelligence", line: "A qualified, skilled team with solutions under one roof." },
  ],
  areas: {
    "Estate Management": "Property, security, maintenance and housekeeping for large estates.",
    "Cleaner Cities": "Waste management and cleanliness programmes for cities.",
    Technology: "Matrix Track and the other products from Apricity Digital Labs.",
  } as Record<string, string>,
} as const;
