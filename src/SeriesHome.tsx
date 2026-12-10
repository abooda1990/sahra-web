import { useDeferredValue, useEffect, useMemo, useState } from "react";
import {
  episodeUrl,
  getSeries,
  getSeriesGenres,
  getSeriesInfo,
  getSeriesCategories,
  type Account,
  type Category,
  type SeriesGenres,
  type Episode,
  type Series,
} from "./api";
import Player from "./Player";
import { episodeKey, loadProgress, finished, forgetSeries } from "./progress";
import { groupCopies } from "./copies";
import { language, cleanTitle } from "./title";
import Grid from "./Grid";
import Row from "./Row";
import SeriesCard from "./SeriesCard";
import SeriesDetails from "./SeriesDetails";
import { genreId, genreName } from "./genres";
import Hero from "./Hero";
import { playableOf, upNext } from "./episodes";
import { useReturn } from "./useReturn";
import { useT } from "./i18n";

type View = "genre" | "category" | "year";

// the ways to group the rows; each one is also its button's text key
const views: View[] = ["genre", "category", "year"];

// groupBy puts each series in every group keysOf gives it, keeping the order of the list
function groupBy(
  list: Series[],
  keysOf: (series: Series) => string[],
): Map<string, Series[]> {
  const groups = new Map<string, Series[]>();
  for (const s of list) {
    for (const key of keysOf(s)) {
      const group = groups.get(key);
      if (group) {
        group.push(s);
      } else {
        groups.set(key, [s]);
      }
    }
  }
  return groups;
}

// genreIds gives a series' genre ids: TMDB's when cmd/seriesgenres found them, else the names we
// know in the provider's text ("Crime, Drama" or "Crime / Drama"). Empty when there are none.
function genreIds(series: Series, extra: SeriesGenres): number[] {
  const ids = extra[series.series_id]?.genres ?? [];
  if (ids.length > 0) return ids;
  const fromText = (series.genre ?? "")
    .split(/[,/]/)
    .map(genreId)
    .filter((id) => id !== undefined);
  return [...new Set(fromText)];
}

// genresOf gives the row a series goes in: its first genre's id, so it shows in one row only.
// "0" is Other. The row keys are ids, not names, so they stay the same in every language.
function genresOf(series: Series, extra: SeriesGenres): string[] {
  return [String(genreIds(series, extra)[0] ?? 0)];
}

// startYear is the year the series started: the provider's ("2020-03-23" -> "2020"), else TMDB's
function startYear(series: Series, extra: SeriesGenres): string | undefined {
  const year =
    series.releaseDate?.match(/^\d{4}/)?.[0] ?? extra[series.series_id]?.year;
  return year ? String(year) : undefined;
}

// yearOf gives the row a series goes in by year: "" when the year is not known
function yearOf(series: Series, extra: SeriesGenres): string[] {
  return [startYear(series, extra) ?? ""];
}

// otherLast is 1 for the row of the series with no genre ("0") or no year (""), so sorting by it
// puts that row at the bottom
function otherLast(key: string): number {
  return key === "0" || key === "" ? 1 : 0;
}

//rank : the copy to show is the lowest :Arabic first, the extension is per episode, so unlike the
// movie there is no mp4 to prefer here
function rank(s: Series): number {
  return language(s.name) === "AR" ? 0 : 1;
}

//backdropOf is a series' wide picture, "" when there is none or the provider gave a poster
// (TMDB' poster sizes look like "w600_and_h900_bestv2")
function backdropOf(series: Series): string {
  const url = series.backdrop_path?.[0] ?? "";
  return url.includes("_and_h") ? "" : url;
}

type Props = { account: Account; query: string };

// SeriesHome shows the series in rows (by genre, category or year, the user picks), the newest
// first in each row, and searches them by name
function SeriesHome({ account, query }: Props) {
  const { lang, t } = useT();
  const [series, setSeries] = useState<Series[]>([]);
  const [categories, setCategories] = useState<Category[]>([]);
  const [extra, setExtra] = useState<SeriesGenres>({});
  const [error, setError] = useState("");
  const [view, setView] = useState<View>("genre");
  const [selected, setSelected] = useState<Series | null>(null);
  const [playing, setPlaying] = useState<{
    show: Series;
    episode: Episode;
    all: Episode[];
  } | null>(null);

  const [expanded, setExpanded] = useState<{
    title: string;
    series: Series[];
  } | null>(null);
  const searched = useDeferredValue(query);
  const remember = useReturn(selected !== null || playing !== null);

  // select opens a series from the list, remembering where the user was in it
  function select(show: Series) {
    remember();
    setSelected(show);
  }

  useEffect(() => {
    let ignore = false;
    Promise.all([
      getSeries(account),
      getSeriesCategories(account),
      getSeriesGenres(account),
    ])
      .then(([s, c, g]) => {
        if (!ignore) {
          setSeries(s);
          setCategories(c);
          setExtra(g);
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
    () =>
      [...series].sort(
        (a, b) => Number(b.last_modified) - Number(a.last_modified),
      ),
    [series],
  );

  const copies = useMemo(
    () => groupCopies(newest, (s) => s.name, rank),
    [newest],
  );

  const unique = useMemo(() => copies.map((group) => group[0]), [copies]);
  
  const copiesOf = useMemo(() => {
    const map = new Map<number, Series[]>();
    for (const group of copies) {
      for (const s of group) map.set(s.series_id, group);
    }
    return map;
  }, [copies]);

  const seriesById = useMemo(
    () => new Map(series.map((s) => [s.series_id, s])),
    [series],
  );

  // rows: [title, series] for each row, in the order to show them
  const rows = useMemo((): [string, Series[]][] => {
    if (view === "category") {
      const groups = groupBy(unique, (s) => [s.category_id]);
      return categories.flatMap((c): [string, Series[]][] => {
        const list = groups.get(c.category_id);
        return list ? [[c.category_name, list]] : [];
      });
    }
    if (view === "year") {
      return [...groupBy(unique, (s) => yearOf(s, extra))].sort(
        (a, b) =>
          otherLast(a[0]) - otherLast(b[0]) || Number(b[0]) - Number(a[0]),
      );
    }
    return [...groupBy(unique, (s) => genresOf(s, extra))].sort(
      (a, b) => otherLast(a[0]) - otherLast(b[0]) || b[1].length - a[1].length,
    );
  }, [view, unique, categories, extra]);

  const results = useMemo(() => {
    const q = searched.trim().toLocaleLowerCase();
    if (q === "") return [];
    return unique
      .filter((s) => s.name.toLocaleLowerCase().includes(q))
      .slice(0, 60);
  }, [unique, searched]);

  // featured: the newest series with a wide picture, for the hero. The list has the plot, the
  // picture and the trailer already: no requests, unlike the movies
  const featured = useMemo(
    () => unique.filter((s) => backdropOf(s) !== "").slice(0, 5),
    [unique],
  );

  // titleOf turns a row's key into its title in the user's language
  function titleOf(key: string): string {
    if (view === "genre") return genreName(Number(key), lang);
    if (view === "year") return key || t("other");
    return key; // a category: the provider's name
  }

  function cards(list: Series[]) {
    return list.map((s) => (
      <SeriesCard key={s.series_id} series={s} onSelect={select} />
    ));
  }

  // slideOf : what the hero shows for a series. Some plots come with backslashes(\""), droped
  function slideOf(s: Series) {
    const rating = Number(s.rating);
    const ids = genreIds(s, extra);
    return {
      title: cleanTitle(s.name).title,
      meta: [
        startYear(s, extra),
        ids.length > 0 ? genreName(ids[0], lang) : "",
        rating > 0 ? `★ ${rating}` : "",
      ]
        .filter(Boolean)
        .join(" · "),
      plot: s.plot?.replace(/\\/g, ""),
      image: backdropOf(s),
      trailer: s.youtube_trailer,
    };
  }

  // playSeries plays a series from the hero: where the user stopped, else the first episode.
  // When its episodes cannot be loaded, or none plays in a browser, the details open instead.
  async function playSeries(show: Series) {
    remember();
    try {
      const info = await getSeriesInfo(account, show);
      const playable = playableOf(info.episodes);
      const episode = upNext(playable) ?? playable[0];
      if (episode) setPlaying({ show, episode, all: playable });
      else setSelected(show);
    } catch {
      setSelected(show);
    }
  }

  // watching: the series with an episode in progress, the one watched last first
  const watching = [
    ...new Set(
      Object.values(loadProgress())
        .filter((p) => p.series !== undefined)
        .sort((a, b) => b.at - a.at)
        .map((p) => p.series),
    ),
  ]
    .map((id) => seriesById.get(id as number))
    .filter((s) => s !== undefined);

  if (playing) {
    const { show, episode, all } = playing;
    const next = all[all.indexOf(episode) + 1];

    function closePlayer() {
      const p = loadProgress()[episodeKey(episode.id)];
      if (!next && p && finished(p)) forgetSeries(show.series_id);
      setPlaying(null);
    }
    return (
      <Player
        key={episode.id}
        url={(start) => episodeUrl(account, episode, start)}
        direct={episode.container_extension === "mp4"}
        duration={episode.info?.duration_secs ?? 0}
        progressKey={episodeKey(episode.id)}
        series={show.series_id}
        onEnded={() =>
          next ? setPlaying({ show, episode: next, all }) : closePlayer()
        }
        onClose={closePlayer}
      />
    );
  }

  if (selected) {
    return (
      <SeriesDetails
        key={selected.series_id}
        account={account}
        series={selected}
        onPlay={(episode, all) => setPlaying({ show: selected, episode, all })}
        copies={copiesOf.get(selected.series_id) ?? [selected]}
        onPick={setSelected}
        onClose={() => setSelected(null)}
        genres={genreIds(selected, extra).map((id) => genreName(id, lang))}
        year={startYear(selected, extra)}
      />
    );
  }

  if (error) return <p>{error}</p>;
  if (categories.length === 0) return <p>{t("loading")}</p>;

  if (expanded && query.trim() === "") {
    return (
      <Grid
        title={expanded.title}
        items={expanded.series}
        render={cards}
        onClose={() => setExpanded(null)}
      />
    );
  }

  if (query.trim() !== "") {
    return (
      <main>
        <div className="results">
          {cards(results)}
          {results.length === 0 && <p>{t("noSeries")}</p>}
        </div>
      </main>
    );
  }

  return (
    <main>
      <Hero
        items={featured}
        slideOf={slideOf}
        onPlay={playSeries}
        onInfo={select}
      />

      {watching.length > 0 && (
        <Row title={t("continueWatching")}>{cards(watching)}</Row>
      )}

      <div className="views">
        {views.map((id) => (
          <button
            key={id}
            className={id === view ? "copy current" : "copy"}
            onClick={() => setView(id)}
          >
            {t(id)}
          </button>
        ))}
      </div>
      {rows.map(([key, list]) => (
        <Row
          key={key}
          title={titleOf(key)}
          onSeeAll={() => {
            setExpanded({ title: titleOf(key), series: list });
            window.scrollTo(0, 0);
          }}
        >
          {cards(list.slice(0, 20))}
        </Row>
      ))}
    </main>
  );
}

export default SeriesHome;
