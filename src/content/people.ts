// Leadership. Name, title, photo and description come only from each person's LinkedIn profile PDF
// (supplied by the CTO 2026-12-21); honorifics from docs/FACTS.md. No description = profile had none.
export type Person = {
  id: string;
  name: string;
  title: string;
  photo?: string;
  about?: string[];
  linkedin: string;
  level: 1 | 2 | 3;
};

const li = (slug: string) => `https://www.linkedin.com/in/${slug}`;

export const PEOPLE: Person[] = [
  {
    id: "sunpreet-singh", level: 1, name: "Captain Sunpreet Singh", title: "Founder and Managing Director",
    photo: "/people/sunpreet-singh.jpg", linkedin: li("sunpreet-singh-30480157"),
    about: [
      "Army veteran. Founded Human Matrix in August 2011 and leads the group across urban services, facility management, technology-enabled governance, environmental infrastructure and citizen-service operations.",
      "Works with government institutions, urban local bodies and private organisations to build scalable, measurable, execution-driven solutions.",
    ],
  },
  { id: "rajie-negi", level: 1, name: "Rajie Negi", title: "Director", photo: "/people/rajie-negi.jpg", linkedin: li("rajie-negi-018b581b8") },
  { id: "manu-sharma", level: 2, name: "Captain Manu Sharma", title: "VP Operations", photo: "/people/manu-sharma.jpg", linkedin: li("captain-manu-sharma-a05253302") },
  {
    id: "nitin-bhatnagar", level: 2, name: "Colonel Nitin Bhatnagar", title: "Consultant, Swachh Bharat Mission and Integrated Facilities Management",
    photo: "/people/nitin-bhatnagar.jpg", linkedin: li("nitin-bhatnagar-897578363"),
  },
  {
    id: "pavanjeet-saluja", level: 3, name: "Major Pavanjeet Saluja (Retd)", title: "Retired Indian Army officer",
    photo: "/people/pavanjeet-saluja.jpg", linkedin: li("majorpavanjeet-saluja-retd-6b307a119"),
    about: [
      "11 years in the Indian Army, from Operations Team Lead in Ladakh to Senior Security Manager, with experience in crisis management, training and operations. Led induction training for about 300 recruits a quarter.",
      "Later a Manager in security and loss prevention at Amazon. IIM Indore alumnus, with a B.E. in Computer Science and Engineering and an MBA in Human Resource Management.",
    ],
  },
  {
    id: "aditi-agrawal", level: 3, name: "Aditi Agrawal", title: "Director, Projects and People Management",
    photo: "/people/aditi-agrawal.jpg", linkedin: li("aditi-agrawal0502"),
    about: [
      "11 years in waste management, process digitisation, brand communication and marketing. Joined Human Matrix in 2020 as Head of Projects (India).",
      "Has managed waste management projects for more than 10 urban local bodies across the country. Computer engineer with an MBA in product design and management.",
    ],
  },
  {
    id: "amitoj-tuteja", level: 3, name: "Amitoj Singh Tuteja", title: "Country Head, Waste Management",
    photo: "/people/amitoj-tuteja.jpg", linkedin: li("amitoj-singh-tuteja-73b196108"),
    about: [
      "With Human Matrix since October 2019, from SWM and SBM expert to Head of Waste Management Operations and, since March 2026, Country Head.",
      "Skilled in integrated solid and liquid waste management. Certified Integrated Solid Waste Management Technical Associate.",
    ],
  },
];
