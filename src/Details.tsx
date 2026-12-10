import { useEffect, useState } from "react";
import { getMovieInfo, type Account, type Movie, type MovieInfo } from "./api";
import { language } from "./title";
import { useT } from "./i18n";

type Props = {
  account: Account;
  movie: Movie;
  copies: Movie[];
  onPick: (copy: Movie) => void;
  onPlay: () => void;
  onClose: () => void;
};

function Details({ account, movie, copies, onPick, onPlay, onClose }: Props) {
  const { t } = useT();
  const [info, setInfo] = useState<MovieInfo["info"] | null>(null);
  const [error, setError] = useState("");

  useEffect(() => {
    let ignore = false;
    getMovieInfo(account, movie)
      .then((data) => {
        if (!ignore) setInfo(data.info);
      })
      .catch((err) => {
        if (!ignore)
          setError(err instanceof Error ? err.message : "Could not load");
      });
    return () => {
      ignore = true;
    };
  }, [account, movie]);

  const backdrop = info?.backdrop_path?.[0] ?? movie.stream_icon;
  const canPlay = info?.video?.codec_name !== "hevc";
  const rating = Number(info?.rating);
  const meta = [info?.year, info?.duration, rating > 0 ? ` ★ ${rating}` : ""]
    .filter(Boolean)
    .join(".");

  return (
    <div className="details" style={{ backgroundImage: `url(${backdrop})` }}>
      <button className="details-back" onClick={onClose}>
        {t("back")}
      </button>
      <div className="details-body">
        <img className="poster" src={movie.stream_icon} alt={movie.name} />
        <div>
          <h1 dir="auto">{movie.name}</h1>
          <p className="details-meta">{meta}</p>
          {error && <p> {error}</p>}
          {!info && !error && <p>{t("loading")}</p>}
          {info?.plot && <p dir="auto">{info.plot}</p>}
          {info?.cast && (
            <p dir="auto">
              <b>{t("cast")}</b> <span dir="auto">{info.cast}</span>
            </p>
          )}
          {info?.director && (
            <p>
              <b>{t("director")}</b> {info.director}
            </p>
          )}
          {copies.length > 1 && (
            <div className="copies">
              {copies.map((c) => (
                <button
                  key={c.stream_id}
                  className={
                    c.stream_id === movie.stream_id ? "copy current" : "copy"
                  }
                  onClick={() => onPick(c)}
                >
                  {language(c.name) || t("other")} ·{" "}
                  {c.container_extension.toUpperCase()}
                </button>
              ))}
            </div>
          )}
          <button
            className="play"
            onClick={onPlay}
            disabled={!info || !canPlay}
          >
            ▶ {t("play")}
          </button>
          {info && !canPlay && (
            <p>{t("cantPlay")}</p>
          )}
        </div>
      </div>
    </div>
  );
}

export default Details;
