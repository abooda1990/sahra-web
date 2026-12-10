import { useDeferredValue, useEffect, useMemo, useState } from "react";
import {
  getCategories,
  getGenres,
  getMovies,
  getMovieInfo,
  type MovieInfo,
  type Account,
  type Category,
  type Genres,
  type Movie,
} from "./api";
import Row from "./Row";
import Details from "./Details";
import MoviePlayer from "./MoviePlayer";
import { genreName, lastGenres } from "./genres";
import MovieCard from "./MovieCard";
import { loadProgress } from "./progress";
import Grid from "./Grid";
import { cleanTitle, language } from "./title";
import { groupCopies } from "./copies";
import Hero from "./Hero";
import { useReturn } from "./useReturn";
import { useT } from "./i18n";

// isMatch: a football match is never grouped, two matches can share a name
function isMatch(m: Movie, genres: Genres): boolean {
  return genres[String(m.stream_id)]?.includes(-1) ?? false;
}

// rank: the copy to show is the lowest: Arabic subtitles first, then mp4 (plays and seeks in a browser)
function rank(m: Movie): number {
  return (
    (language(m.name) === "AR" ? 0 : 2) +
    (m.container_extension === "mp4" ? 0 : 1)
  );
}

// Featured is a movie in the hero, with its info (plot, backdrop) asked for it
type Featured = { movie: Movie; info: MovieInfo["info"] };

type Props = { account: Account; query: string };

function Home({ account, query }: Props) {
  const { lang, t } = useT();
  const [movies, setMovies] = useState<Movie[]>([]);
  const [categories, setCategories] = useState<Category[]>([]);
  const [genres, setGenres] = useState<Genres>({});
  const [selected, setSelected] = useState<Movie | null>(null);
  const [playing, setPlaying] = useState<Movie | null>(null);
  const [featured, setFeatured] = useState<Featured[]>([]);
  const [error, setError] = useState("");
  const searched = useDeferredValue(query);
  const [expanded, setExpanded] = useState<{
    title: string;
    movies: Movie[];
  } | null>(null);
  const remember = useReturn(selected !== null || playing !== null);

  // select and play open a movie from the list, remembering where the user was in it
  function select(movie: Movie) {
    remember();
    setSelected(movie);
  }

  function play(movie: Movie) {
    remember();
    setPlaying(movie);
  }

  useEffect(() => {
    let ignore = false;
    Promise.all([
      getMovies(account),
      getCategories(account),
      getGenres(account),
    ])
      .then(([m, c, g]) => {
        if (!ignore) {
          setMovies(m);
          setCategories(c);
          setGenres(g);
        }
      })
      .catch((err) => {
        if (!ignore)
          setError(err instanceof Error ? err.message : "Could not load");
      });
    return () => {
      ignore = true;
    };
  }, [account]);

  const newest = useMemo(
    () => [...movies].sort((a, b) => Number(b.added) - Number(a.added)),
    [movies],
  );

  // copies: each movie's copies, the best first (football matches stay alone)
  const copies = useMemo(
    () =>
      groupCopies(
        newest,
        (m) => m.name,
        rank,
        (m) => isMatch(m, genres),
      ),
    [newest, genres],
  );

  // unique: one movie for each group, its best copy
  const unique = useMemo(() => copies.map((group) => group[0]), [copies]);

  //copiesOf : a movie's stream_id -> all the copies of that movie (for the buttons Details)
  const copiesOf = useMemo(() => {
    const map = new Map<number, Movie[]>();
    for (const group of copies) {
      for (const m of group) map.set(m.stream_id, group);
    }
    return map;
  }, [copies]);

  // movieById finds a movie by its stream_id fast (for the movies in progress)
  const movieById = useMemo(
    () => new Map(movies.map((m) => [m.stream_id, m])),
    [movies],
  );

  const byCategory = useMemo(() => {
    const groups = new Map<string, Movie[]>();
    for (const m of unique) {
      const group = groups.get(m.category_id);
      if (group) {
        group.push(m);
      } else {
        groups.set(m.category_id, [m]);
      }
    }
    return groups;
  }, [unique]);
  // byGenre: one row per genre, the biggest first. A movie with two genres is in both rows;
  // one with none (or newer than genres.json) is in "Other" (id 0). Empty when there are no genres.

  const byGenre = useMemo(() => {
    const groups = new Map<number, Movie[]>();
    if (Object.keys(genres).length === 0) return [];
    for (const m of unique) {
      const id = genres[String(m.stream_id)]?.[0] ?? 0;
      const group = groups.get(id);
      if (group) {
        group.push(m);
      } else {
        groups.set(id, [m]);
      }
    }
    return [...groups].sort((a, b) => {
      const lastA = lastGenres.indexOf(a[0]);
      const lastB = lastGenres.indexOf(b[0]);
      if (lastA !== lastB) return lastA - lastB;
      return b[1].length - a[1].length;
    });
  }, [unique, genres]);

  const results = useMemo(() => {
    const q = searched.trim().toLocaleLowerCase();
    if (q === "") return [];
    return unique
      .filter((m) => m.name.toLocaleLowerCase().includes(q))
      .slice(0, 60);
  }, [unique, searched]);

  const fresh = useMemo(
    () =>
      unique
        .filter((m) => {
          const ids = genres[String(m.stream_id)];
          return ids !== undefined && ids.length > 0 && !ids.includes(-1);
        })
        .slice(0, 8),
    [unique, genres],
  );

  useEffect(() => {
    if (fresh.length === 0) return;
    let ignore = false;
    Promise.all(
      fresh.map((movie) =>
        getMovieInfo(account, movie)
          .then((r) => ({ movie, info: r.info }))
          .catch(() => null),
      ),
    ).then((list) => {
      if (ignore) return;
      setFeatured(
        list
          .filter((f) => f !== null)
          .filter((f) => f.info.backdrop_path?.[0])
          .slice(0, 5),
      );
    });
    return () => {
      ignore = true;
    };
  }, [account, fresh]);

  if (playing) {
    return (
      <MoviePlayer
        account={account}
        movie={playing}
        onClose={() => setPlaying(null)}
      />
    );
  }

  if (selected) {
    return (
      <Details
        key={selected.stream_id}
        account={account}
        movie={selected}
        copies={copiesOf.get(selected.stream_id) ?? [selected]}
        onPick={setSelected}
        onPlay={() => setPlaying(selected)}
        onClose={() => setSelected(null)}
      />
    );
  }

  if (error) return <p>{error}</p>;
  if (categories.length === 0) return <p>{t("loading")}</p>;

  const progress = loadProgress();

  const watching = Object.entries(progress)
    .filter(([, p]) => p.series === undefined)
    .sort((a, b) => b[1].at - a[1].at)
    .map(([id]) => movieById.get(Number(id)))
    .filter((m) => m !== undefined);

  // cards turns movies into poster buttons, each with its watched bar
  function cards(list: Movie[], onSelect: (movie: Movie) => void) {
    return list.map((m) => (
      <MovieCard
        key={m.stream_id}
        account={account}
        movie={m}
        progress={progress[m.stream_id]}
        onSelect={onSelect}
      />
    ));
  }

  if (expanded && query.trim() === "") {
    return (
      <Grid
        items={expanded.movies}
        title={expanded.title}
        render={(visible) => cards(visible, select)}
        onClose={() => setExpanded(null)}
      />
    );
  }

  // seeAll opens one row as a full grid, from the top of the page
  function seeAll(title: string, list: Movie[]) {
    setExpanded({ title, movies: list });
    window.scrollTo(0, 0);
  }

  // slideOf: what the hero shows for a movie
  function slideOf({ movie, info }: Featured) {
    const rating = Number(info.rating);
    return {
      title: cleanTitle(movie.name).title,
      meta: [
        info.year,
        genreName(genres[String(movie.stream_id)]?.[0] ?? 0, lang),
        rating > 0 ? `★ ${rating}` : "",
      ]
        .filter(Boolean)
        .join(" · "),
      plot: info.plot,
      image: info.backdrop_path?.[0] ?? movie.stream_icon,
      trailer: info.youtube_trailer,
    };
  }

  const rows =
    byGenre.length > 0
      ? byGenre.map(([id, inGenre]) => (
          <Row
            key={id}
            title={genreName(id, lang)}
            onSeeAll={() => seeAll(genreName(id, lang), inGenre)}
          >
            {cards(inGenre.slice(0, 20), select)}
          </Row>
        ))
      : categories.map((c) => {
          const inCategory = byCategory.get(c.category_id);
          if (!inCategory) return null;
          return (
            <Row
              key={c.category_id}
              title={c.category_name}
              onSeeAll={() => seeAll(c.category_name, inCategory)}
            >
              {cards(inCategory.slice(0, 20), select)}
            </Row>
          );
        });

  return (
    <main>
      {query.trim() === "" ? (
        <>
          <Hero
            items={featured}
            slideOf={slideOf}
            onPlay={(f) => play(f.movie)}
            onInfo={(f) => select(f.movie)}
          />

          {watching.length > 0 && (
            <Row title={t("continueWatching")}>{cards(watching, play)}</Row>
          )}

          {rows}
        </>
      ) : (
        <div className="results">
          {cards(results, select)}
          {results.length === 0 && <p>{t("noMovies")}</p>}
        </div>
      )}
    </main>
  );
}

export default Home;
