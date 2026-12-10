import { getSeriesInfo, type Account, type Episode, type Series } from "./api";
import { useState, useEffect } from "react";
import { playableOf, upNext } from "./episodes";
import { language } from "./title";
import { episodeKey, loadProgress } from "./progress";
import { useT } from "./i18n";

type Props = {
  account: Account;
  series: Series;
  genres: string[];
  year?: string;
  copies: Series[];
  onPick: (copy: Series) => void;
  onPlay: (episode: Episode, all: Episode[]) => void;
  onClose: () => void;
};

// minutes gives an episode's length in minutes, 0 when the provider does not know it
function minutes(episode: Episode): number {
  const secs = episode.info?.duration_secs;
  return secs ? Math.round(secs / 60) : 0;
}

function SeriesDetails({
  account,
  series,
  genres,
  year,
  copies,
  onPick,
  onPlay,
  onClose,
}: Props) {
  const { t } = useT();
  const [episodes, setEpisodes] = useState<Record<string, Episode[]> | null>(
    null,
  );
  const [season, setSeason] = useState("");
  const [error, setError] = useState("");

  useEffect(() => {
    let ignore = false;
    getSeriesInfo(account, series)
      .then((data) => {
        if (!ignore) {
          const resume = upNext(playableOf(data.episodes));
          setEpisodes(data.episodes);
          setSeason(
            resume
              ? String(resume.season)
              : (Object.keys(data.episodes)[0] ?? ""),
          );
        }
      })

      .catch((err) => {
        if (!ignore)
          setError(err instanceof Error ? err.message : "Could not load");
      });
    return () => {
      ignore = true;
    };
  }, [account, series]);

  // the keys are season numbers, and JavaScript keeps number-like keys in order: "1", "2", ..., "10"
  const seasons = episodes ? Object.keys(episodes) : [];
  const list = episodes?.[season] ?? [];
  // playable: every episode of every season in order, without the ones a browser can't play,
  // so the next one after the last of a season is the first of the next season

  const playable = episodes ? playableOf(episodes) : [];
  const progress = loadProgress();
  const resume = upNext(playable);
  const first = resume ?? playable[0];

  const rating = Number(series.rating);
  const meta = [year, genres.join(", "), rating > 0 ? `★ ${rating}` : ""]
    .filter(Boolean)
    .join(" · ");

  return (
    <div
      className="details"
      style={{ backgroundImage: `url(${series.cover})` }}
    >
      <button className="details-back" onClick={onClose}>
        {t("back")}
      </button>
      <div className="details-body">
        <img className="poster" src={series.cover} alt={series.name} />
        <div>
          <h1 dir="auto">{series.name}</h1>
          <p className="details-meta">{meta}</p>
          {copies.length > 1 && (
            <div className="copies">
              {copies.map((c) => (
                <button
                  key={c.series_id}
                  className={
                    c.series_id === series.series_id ? "copy current" : "copy"
                  }
                  title={c.name}
                  onClick={() => onPick(c)}
                >
                  {language(c.name) || t("other")}
                </button>
              ))}
            </div>
          )}
          {series.plot && <p dir="auto">{series.plot}</p>}
          {series.cast && (
            <p dir="auto">
              <b>{t("cast")}</b> {series.cast}
            </p>
          )}
          {error && <p>{error}</p>}
          {!episodes && !error && <p>{t("loading")}</p>}

          {first && (
            <button className="play" onClick={() => onPlay(first, playable)}>
              ▶{" "}
              {t(
                !resume
                  ? "play"
                  : progress[episodeKey(resume.id)]
                    ? "resume"
                    : "next",
              )}{" "}
              S{first.season} · E{first.episode_num}
            </button>
          )}
        </div>
        {episodes && (
          <aside className="details-episodes">
            {seasons.length > 1 && (
              <div className="copies">
                {seasons.map((n) => (
                  <button
                    key={n}
                    className={n === season ? "copy current" : "copy"}
                    onClick={() => setSeason(n)}
                  >
                    {t("season", { n })}
                  </button>
                ))}
              </div>
            )}
            <ol className="episodes">
                  {list.map((e) => (
                    <li key={e.id}>
                      <button
                        className="episode"
                        disabled={e.info?.video?.codec_name === "hevc"}
                        onClick={() => onPlay(e, playable)}
                      >
                        <span>{t("episode", { n: e.episode_num })}</span>
                        <span>
                          {minutes(e) > 0 && t("minutes", { n: minutes(e) })}
                        </span>
                        {progress[episodeKey(e.id)] && (
                          <div className="progress">
                            <div
                              style={{
                                width: `${(progress[episodeKey(e.id)].time / progress[episodeKey(e.id)].duration) * 100}%`,
                              }}
                            />
                          </div>
                        )}
                      </button>
                    </li>
                  ))}
                </ol>
              
            
          </aside>
        )}
      </div>
    </div>
  );
}
export default SeriesDetails;
