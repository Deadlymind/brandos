// Six made-up companies with a mark each, so that the guide is never empty.
// Every mark is one outline in one colour, drawn from circles and straight lines.

export type Sample = { id: string; name: string; tagline: string; width: number; height: number; d: string };

export const samples = [
  { id: "snail", name: "Slow Post", tagline: "Letters that take their time.", width: 103.5, height: 84, d: "M42 84A42 42 0 0 1 42 0A35 35 0 0 1 42 70A28 28 0 0 1 42 14A21 21 0 0 1 42 56A14 14 0 0 1 42 28L42 37A5 5 0 0 0 42 47A12 12 0 0 0 42 23A19 19 0 0 0 42 61A26 26 0 0 0 42 9A33 33 0 0 0 42 75L81 75A6 6 0 0 0 87 69L87 46L79.5 27.5L84.6 25.5L91.5 42.6L98.4 25.5L103.5 27.5L96 46L96 69A15 15 0 0 1 81 84Z" },
  { id: "flower", name: "Late Riser", tagline: "Objects for slow mornings.", width: 100, height: 100, d: "M58 50A21 6.8 0 0 1 100 50A21 6.8 0 0 1 58 50ZM56.928 54A21 6.8 30 0 1 93.301 75A21 6.8 30 0 1 56.928 54ZM54 56.928A21 6.8 60 0 1 75 93.301A21 6.8 60 0 1 54 56.928ZM50 58A21 6.8 90 0 1 50 100A21 6.8 90 0 1 50 58ZM46 56.928A21 6.8 120 0 1 25 93.301A21 6.8 120 0 1 46 56.928ZM43.072 54A21 6.8 150 0 1 6.699 75A21 6.8 150 0 1 43.072 54ZM42 50A21 6.8 180 0 1 0 50A21 6.8 180 0 1 42 50ZM43.072 46A21 6.8 210 0 1 6.699 25A21 6.8 210 0 1 43.072 46ZM46 43.072A21 6.8 240 0 1 25 6.699A21 6.8 240 0 1 46 43.072ZM50 42A21 6.8 270 0 1 50 0A21 6.8 270 0 1 50 42ZM54 43.072A21 6.8 300 0 1 75 6.699A21 6.8 300 0 1 54 43.072ZM56.928 46A21 6.8 330 0 1 93.301 25A21 6.8 330 0 1 56.928 46Z" },
  { id: "nut", name: "Small Repairs", tagline: "Nothing is too small.", width: 100, height: 86.603, d: "M100 43.301L75 86.602L25 86.602L0 43.301L25 0L75 0ZM25 43.301A25 25 0 0 0 75 43.301A25 25 0 0 0 25 43.301ZM39 43.301A11 11 0 0 1 61 43.301A11 11 0 0 1 39 43.301Z" },
  { id: "owl", name: "Night Shift", tagline: "An observatory for light sleepers.", width: 84, height: 98, d: "M0 0C6 9 20 14 42 14C64 14 78 9 84 0L84 56A42 42 0 0 1 0 56ZM5 40A17.5 17.5 0 0 0 40 40A17.5 17.5 0 0 0 5 40ZM44 40A17.5 17.5 0 0 0 79 40A17.5 17.5 0 0 0 44 40ZM14.5 40A8 8 0 0 1 30.5 40A8 8 0 0 1 14.5 40ZM53.5 40A8 8 0 0 1 69.5 40A8 8 0 0 1 53.5 40ZM42 50L35 60L42 72L49 60Z" },
  { id: "cup", name: "Lukewarm", tagline: "Coffee, eventually.", width: 94, height: 91, d: "M4 38L76 38A36 36 0 0 1 4 38ZM58 50A18 18 0 0 1 94 50A18 18 0 0 1 58 50ZM66.5 50A9.5 9.5 0 0 0 85.5 50A9.5 9.5 0 0 0 66.5 50ZM0 82L80 82L80 91L0 91ZM24.5 26L24.5 12A3.5 3.5 0 0 1 31.5 12L31.5 26A3.5 3.5 0 0 1 24.5 26ZM36.5 26L36.5 3.5A3.5 3.5 0 0 1 43.5 3.5L43.5 26A3.5 3.5 0 0 1 36.5 26ZM48.5 26L48.5 12A3.5 3.5 0 0 1 55.5 12L55.5 26A3.5 3.5 0 0 1 48.5 26Z" },
  { id: "viaduct", name: "Dawdle", tagline: "By rail, the long way round.", width: 100, height: 76, d: "M0 0L100 0L100 76L0 76ZM8 76L44 76L44 54A18 18 0 0 0 8 54ZM56 76L92 76L92 54A18 18 0 0 0 56 54ZM8 27L22 27L22 16A7 7 0 0 0 8 16ZM30 27L44 27L44 16A7 7 0 0 0 30 16ZM56 27L70 27L70 16A7 7 0 0 0 56 16ZM78 27L92 27L92 16A7 7 0 0 0 78 16Z" },
] as const satisfies readonly Sample[];

export type SampleId = (typeof samples)[number]["id"];
export const sampleOf = (id: string): Sample | undefined => samples.find((sample) => sample.id === id);
