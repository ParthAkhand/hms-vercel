// The official places we have worked (33), supplied by the CTO 2026-12-22. Older 14 came from FACTS (docs/design/SPEC.md section 0).
// Original 14 coordinates verified 2026-12-12 against Wikipedia page coordinates (en.wikipedia.org/w/api.php?prop=coordinates)
// and, for Nagpur, Wikidata Q1513 property P625 (wikidata.org). Rounded to 2 decimals (the 19 added 2026-12-22 are from general knowledge, not yet checked against a source). Sorted west to east:
// that order is the lighting order in the hero.

export type City = {
  name: string;
  lat: number;
  lon: number;
};

export const CITIES: readonly City[] = [
  { name: "Pimpri Chinchwad", lat: 18.62, lon: 73.8 },
  { name: "Pune", lat: 18.52, lon: 73.86 },
  { name: "Dondaicha", lat: 21.32, lon: 74.57 },
  { name: "Dhar", lat: 22.6, lon: 75.3 },
  { name: "Pithampur", lat: 22.61, lon: 75.7 },
  { name: "Mhow", lat: 22.55, lon: 75.76 },
  { name: "Ujjain", lat: 23.18, lon: 75.78 },
  { name: "Jaipur", lat: 26.92, lon: 75.82 },
  { name: "Indore", lat: 22.72, lon: 75.86 },
  { name: "Dewas", lat: 22.96, lon: 76.06 },
  { name: "Gurugram", lat: 28.46, lon: 77.03 },
  { name: "Hindaun", lat: 26.73, lon: 77.03 },
  { name: "Raghogarh", lat: 24.43, lon: 77.2 },
  { name: "Delhi", lat: 28.61, lon: 77.21 },
  { name: "Faridabad", lat: 28.41, lon: 77.31 },
  { name: "Guna", lat: 24.65, lon: 77.32 },
  { name: "Bhopal", lat: 23.26, lon: 77.41 },
  { name: "Ghaziabad", lat: 28.67, lon: 77.42 },
  { name: "Shivpuri", lat: 25.42, lon: 77.66 },
  { name: "Agra", lat: 27.18, lon: 78.02 },
  { name: "Dehradun", lat: 30.32, lon: 78.03 },
  { name: "Gwalior", lat: 26.22, lon: 78.18 },
  { name: "Nizampet", lat: 17.51, lon: 78.38 },
  { name: "Hyderabad", lat: 17.39, lon: 78.49 },
  { name: "Secunderabad", lat: 17.44, lon: 78.5 },
  { name: "Orchha", lat: 25.35, lon: 78.64 },
  { name: "Chhindwara", lat: 22.06, lon: 78.94 },
  { name: "Nagpur", lat: 21.15, lon: 79.08 },
  { name: "Lucknow", lat: 26.85, lon: 80.95 },
  { name: "Raipur", lat: 21.24, lon: 81.63 },
  { name: "Patna", lat: 25.59, lon: 85.14 },
  { name: "Howrah", lat: 22.59, lon: 88.31 },
  // Nagaland is a state: plotted at its capital, Kohima.
  { name: "Nagaland", lat: 25.67, lon: 94.11 },
];
