import { z } from "zod";

export type Movie = {
  id: string;
  title: string;
  year?: number;
  director?: string;
  locked: boolean;
};

export function movieHeadline(movie: Movie): string {
  const y = movie.year ? String(movie.year) : null;
  const d = movie.director ? `dir. ${movie.director}` : null;
  const parts = [y, d].filter(Boolean);
  return parts.length ? `"${movie.title}" (${parts.join(", ")})` : `"${movie.title}"`;
}

export const CUSTOM_MOVIE_ID = "custom";

export const CustomMoviePayloadSchema = z.object({
  title: z.string().min(1).max(200),
  year: z.number().int().positive().optional(),
  director: z.string().max(120).optional(),
});
export type CustomMoviePayload = z.infer<typeof CustomMoviePayloadSchema>;

export function resolveMovie(
  movieId: string,
  custom?: CustomMoviePayload,
): Movie | undefined {
  if (movieId === CUSTOM_MOVIE_ID && custom) {
    return {
      id: CUSTOM_MOVIE_ID,
      title: custom.title,
      year: custom.year,
      director: custom.director,
      locked: false,
    };
  }
  return getMovie(movieId);
}

export const MOVIES: Movie[] = [
  {
    id: "crystal-skull",
    title: "Indiana Jones and the Kingdom of the Crystal Skull",
    year: 2008,
    director: "Steven Spielberg",
    locked: false,
  },
  {
    id: "phantom-menace",
    title: "Star Wars: Episode I – The Phantom Menace",
    year: 1999,
    director: "George Lucas",
    locked: false,
  },
  {
    id: "attack-of-the-clones",
    title: "Star Wars: Episode II – Attack of the Clones",
    year: 2002,
    director: "George Lucas",
    locked: false,
  },
  {
    id: "revenge-of-the-sith",
    title: "Star Wars: Episode III – Revenge of the Sith",
    year: 2005,
    director: "George Lucas",
    locked: false,
  },
  {
    id: "force-awakens",
    title: "Star Wars: Episode VII – The Force Awakens",
    year: 2015,
    director: "J.J. Abrams",
    locked: false,
  },
  {
    id: "last-jedi",
    title: "Star Wars: Episode VIII – The Last Jedi",
    year: 2017,
    director: "Rian Johnson",
    locked: false,
  },
  {
    id: "rise-of-skywalker",
    title: "Star Wars: Episode IX – The Rise of Skywalker",
    year: 2019,
    director: "J.J. Abrams",
    locked: false,
  },
  {
    id: "rogue-one",
    title: "Rogue One: A Star Wars Story",
    year: 2016,
    director: "Gareth Edwards",
    locked: false,
  },
  {
    id: "hobbit-unexpected-journey",
    title: "The Hobbit: An Unexpected Journey",
    year: 2012,
    director: "Peter Jackson",
    locked: false,
  },
  {
    id: "hobbit-desolation-of-smaug",
    title: "The Hobbit: The Desolation of Smaug",
    year: 2013,
    director: "Peter Jackson",
    locked: false,
  },
  {
    id: "hobbit-battle-of-five-armies",
    title: "The Hobbit: The Battle of the Five Armies",
    year: 2014,
    director: "Peter Jackson",
    locked: false,
  },
  {
    id: "a-knights-tale",
    title: "A Knight's Tale",
    year: 2001,
    director: "Brian Helgeland",
    locked: false,
  },
  {
    id: "cast-away",
    title: "Cast Away",
    year: 2000,
    director: "Robert Zemeckis",
    locked: false,
  },
  {
    id: "prometheus",
    title: "Prometheus",
    year: 2012,
    director: "Ridley Scott",
    locked: false,
  },
  {
    id: "the-patriot",
    title: "The Patriot",
    year: 2000,
    director: "Roland Emmerich",
    locked: false,
  },
];

export function getMovie(id: string): Movie | undefined {
  return MOVIES.find((m) => m.id === id);
}
