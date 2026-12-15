// Broad regions have a representative point, never a hotel or inferred town.
// Add a confirmed stop to its own list. Visitor pins never enter these records.
export type Point = { lat: number; lon: number };
export type Place = Point & { name: string; region: string; memory?: string };
export type List = 'visited' | 'next' | 'bucket';

export const places: Record<List, Place[]> = {
  visited: [
    { name: 'New York City', region: 'United States', lat: 40.72, lon: -74, memory: 'I went to New York solo for Stan Launchpad. My work on Anticipy got me there.' },
    { name: 'Vancouver', region: 'British Columbia, Canada', lat: 49.28, lon: -123.12 },
    { name: 'California', region: 'United States', lat: 37.2, lon: -119.5 },
    { name: 'Mexico', region: 'North America', lat: 23.6, lon: -102.55 },
    { name: 'Goa', region: 'India', lat: 15.32, lon: 74.1 },
    { name: 'Bangkok', region: 'Thailand', lat: 13.75, lon: 100.51 },
  ],
  next: [
    { name: 'Dominican Republic', region: 'Caribbean', lat: 19.1, lon: -70.65, memory: 'I’m heading to the Dominican Republic next.' },
  ],
  bucket: [],
};

export const lifts = [
  { name: 'Bench press', weight: '255', key: 'bench', reps: 2 },
  { name: 'Leg press', weight: '1,200', key: 'leg', reps: 6 },
  { name: 'Dumbbell shoulder press', weight: '90', key: 'shoulder', reps: 8 },
] as const;

export const lyrics = [
  'Take the long way home',
  'Keep the porch light on',
  'We said one more song',
  'That was three songs ago',
];
