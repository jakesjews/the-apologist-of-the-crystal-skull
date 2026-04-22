export type Movie = {
  id: string;
  title: string;
  year: number;
  director: string;
  tagline: string;
  commonComplaints: string[];
  hiddenStrengths: string[];
  locked: boolean;
};

export const MOVIES: Movie[] = [
  {
    id: "crystal-skull",
    title: "Indiana Jones and the Kingdom of the Crystal Skull",
    year: 2008,
    director: "Steven Spielberg",
    tagline: "Defend the fourth crusade of Dr. Jones.",
    commonComplaints: [
      "the nuked fridge",
      "CGI gophers and monkey-swinging Mutt",
      "interdimensional beings / aliens",
      "Shia LaBeouf as Mutt Williams",
      "aging Indy, a quarter-century later",
      "the tone feels un-Indy compared to Raiders / Last Crusade",
    ],
    hiddenStrengths: [
      "fits perfectly as a 1950s sci-fi B-movie pastiche, like Raiders was to 1930s serials",
      "earnest engagement with Cold War / Red Scare anxiety and mid-century pulp",
      "the Peruvian / jungle location work and practical stunts in the warehouse and factory raid",
      "thematic focus on aging, legacy, and passing the torch to the next generation",
      "Karen Allen's return as Marion grounds the emotional stakes",
      "John Williams' score remains lush and mythic",
      "crystal skulls tie back to real 19th/20th-century occult archaeology hoaxes — on-theme pulp",
    ],
    locked: false,
  },
];

export function getMovie(id: string): Movie | undefined {
  return MOVIES.find((m) => m.id === id);
}
