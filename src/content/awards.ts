// The 7 awards verbatim from docs/FACTS.md "Awards". Years and wording are CONFIRM (one tag on the list).
export const AWARDS_CONFIRM = true;

export type Award = { title: string; detail?: string; image?: string };

export const AWARDS: Award[] = [
  { title: "PRCA 2023, 2nd Winner, Organisation of the Year", detail: "Plastic Recycling Conference Asia", image: "/images/prca.jpg" },
  { title: "Swachhta Seva Samman", detail: "Indore Municipal Corporation" },
  { title: "Certificates of appreciation, Collector Indore", detail: "Republic Day 2022, 75th Independence Day 2021" },
  { title: "SKOCH Order-of-Merit" },
  { title: "CAPSI Badge of Honour" },
  { title: "CAPSI 2nd Security Day trophy" },
  { title: "Associated Industries M.P. honour", image: "/images/samman.jpg" },
];
