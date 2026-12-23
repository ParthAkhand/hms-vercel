// Timeline milestones, in story order. The list and its order come from the CTO (2026-12-15); descriptions from docs/FACTS.md.
// year: null = not known yet; confirm: true = check with the client. Photos are in public/images/timeline (ROADMAP §3a); alt says only what is visible.

export type Milestone = {
  id: string;
  year: number | null;
  title: string;
  text: string;
  confirm: boolean;
  photos: { src: string; width: number; height: number; alt: string }[]; // first is the large print; 2 or 3 in all
};

const print = (name: string, width: number, height: number, alt: string) => ({ src: `/images/timeline/${name}.webp`, width, height, alt });

export const MILESTONES: Milestone[] = [
  { id: "founded", year: 2011, title: "The company is founded", text: "Founded in Indore by Captain Sunpreet Singh, Indian Army veteran. Army veterans lead the work.", confirm: false, photos: [print("guards", 1200, 797, "Uniformed security team in a group"), print("founded-2", 1000, 563, "Uniformed security team standing in rows")] },
  { id: "first-client", year: null, title: "Our first client", text: "The first organisation to trust us with its work.", confirm: true, photos: [print("crew", 1200, 797, "Security guards and sanitation workers together"), print("first-client-2", 1000, 473, "A sanitation vehicle on a narrow street"), print("first-client-3", 1000, 563, "A man at work beside a hedge")] },
  { id: "first-municipal", year: null, title: "First municipal corporation", text: "Our first work for a city's municipal corporation.", confirm: true, photos: [print("municipal", 1200, 900, "Team in front of a Nagar Nigam sign"), print("first-municipal-2", 1000, 750, "Whitewashed marking on a cleaned lane"), print("first-municipal-3", 1000, 563, "Officials walking through a plant visit")] },
  { id: "first-award", year: null, title: "First major award", text: "The first major recognition of the team's work.", confirm: true, photos: [print("award", 1200, 800, "Team on stage receiving a city award"), print("first-award-2", 1000, 562, "Award ceremony on a flower-decked stage"), print("first-award-3", 1000, 750, "People receiving awards on stage")] },
  { id: "apricity", year: null, title: "Apricity Digital Labs", text: "Our technology branch opens: a subsidiary that builds our own software for waste management and facilities.", confirm: true, photos: [print("apricity", 1200, 900, "Command centre screens showing a city map"), print("apricity-2", 1000, 563, "Operators at a row of control-room desks"), print("apricity-3", 1000, 563, "Control room with a large video wall")] },
  { id: "insstanto", year: null, title: "First product: Insstanto", text: "On-demand home cleaning, maid, driver, electrical and security services.", confirm: true, photos: [print("insstanto", 1200, 675, "A phone app in hand"), print("insstanto-2", 1000, 668, "A guest house building")] },
  { id: "matrix-track", year: null, title: "Matrix Track, fully live", text: "Face-recognition attendance for field crews, classrooms and enterprises.", confirm: true, photos: [print("track", 1200, 675, "Operator at a monitoring desk"), print("matrix-track-2", 1000, 563, "Operator beside a screen of colour-coded data"), print("matrix-track-3", 1000, 563, "Staff working in a bright control room")] },
  { id: "swachh-netra", year: null, title: "Task Force and Swachh Netra", text: "The Task Force and Swachh Netra apps join the product line.", confirm: true, photos: [print("netra", 1200, 535, "Field team in yellow shirts"), print("swachh-netra-2", 1000, 563, "Team in yellow shirts"), print("swachh-netra-3", 1000, 750, "Staff group outdoors")] },
  { id: "mrf", year: null, title: "MRF software and a 200 TPD plant", text: "Software that runs a Material Recovery Facility from gate to invoice, and a plant of 200 tonnes per day. Our joint venture Solaris builds recovery facilities.", confirm: true, photos: [print("mrf", 1200, 675, "Aerial view of a waste facility"), print("mrf-2", 1000, 750, "A waste processing plant entrance"), print("mrf-3", 1000, 750, "Blue collection bays at a plant")] },
  { id: "matrix-track-2", year: null, title: "Matrix Track 2.0", text: "Urban governance for municipal corporations: a cleanliness score for every ward, with photo proof.", confirm: true, photos: [print("track2", 1200, 676, "Command centre with a city map on screen"), print("matrix-track-2-2", 1000, 563, "Command-centre workstations"), print("matrix-track-2-3", 1000, 563, "Command-centre workstations in rows")] },
  { id: "estate", year: null, title: "Matrix Estate Management", text: "Runs an estate end to end: guard patrols, requests, and access by role down to the room.", confirm: true, photos: [print("estate", 1200, 797, "IT park building"), print("estate-2", 1000, 563, "Office building at night"), print("estate-3", 1000, 563, "Potted plants on a terrace by a lake")] },
  // Spans 2021 to 2023, so no single year.
  { id: "recognition", year: null, title: "Recognition", text: "Certificates of appreciation from the Collector, Indore, in 2021 and 2022, and a PRCA award in 2023.", confirm: true, photos: [print("recognition", 1200, 800, "A PRCA 2023 trophy"), print("recognition-2", 1000, 955, "A gold commemorative plaque"), print("recognition-3", 1000, 667, "Award ceremony on a flower-decked stage")] },
];

export const TIMELINE_HEADING = "How we got here";
