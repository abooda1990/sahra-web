import { useEffect, useRef, useState } from "react";
import Trailer from "./Trailer";
import { useT } from "./i18n";

// Slide is what the hero shows for one item
export type Slide = {
  title: string;
  meta: string; // "2026 · Drama · ★ 7.8"
  plot?: string;
  image: string; // a wide picture (backdrop)
  trailer?: string; // a YouTube id or link
};

type Props<T> = {
  items: T[];
  slideOf: (item: T) => Slide;
  onPlay: (item: T) => void;
  onInfo: (item: T) => void;
};

// TrailerState: "waiting" until the video really plays, then "playing"; "off" when it cannot
type TrailerState = "waiting" | "playing" | "off";

const showFor = 8000; // how long a slide stays when no trailer plays, in ms

// people who turned motion off in their system get only the still pictures
const calm = window.matchMedia("(prefers-reduced-motion: reduce)").matches;

// Hero is the big picture above the rows: the newest items one after the other, each picture
// slowly zooming and fading into the next. When an item has a trailer it plays over the
// picture, muted, and the next slide waits for its end. The dots jump to one.
function Hero<T>({ items, slideOf, onPlay, onInfo }: Props<T>) {
  const { t } = useT();
  const [index, setIndex] = useState(0);
  const [trailer, setTrailer] = useState<TrailerState>("waiting");
  const [muted, setMuted] = useState(true);
  const [seen, setSeen] = useState(true);
  const heroRef = useRef<HTMLElement>(null);

  // goTo shows another slide; its trailer starts again from waiting
  function goTo(i: number) {
    setIndex(i);
    setTrailer("waiting");
  }

  // after showFor, go to the next one (back to the first after the last), but not while a
  // trailer plays: its end moves on. A click on a dot gives that slide its full time too.
  useEffect(() => {
    if (items.length < 2 || trailer === "playing") return;
    const timer = setTimeout(() => {
      setIndex((i) => (i + 1) % items.length);
      setTrailer("waiting");
    }, showFor);
    return () => clearTimeout(timer);
  }, [index, items.length, trailer]);

  // seen: at least half of the hero is on the screen. Scrolled down to the rows, or on the
  // other tab (hidden), the trailer stops.
  useEffect(() => {
    const hero = heroRef.current;
    if (!hero) return;
    const observer = new IntersectionObserver(
      ([entry]) => {
        const visible = entry.intersectionRatio >= 0.5;
        setSeen(visible);
        if (!visible) setTrailer((t) => (t === "off" ? t : "waiting"));
      },
      { threshold: [0, 0.5] },
    );
    observer.observe(hero);
    return () => observer.disconnect();
  }, [items.length]);

  if (items.length === 0) return null;

  // the list can get shorter while index stays: % keeps it inside
  const current = index % items.length;
  const item = items[current];
  const slide = slideOf(item);

  return (
    <section className="hero" ref={heroRef}>
      {items.map((it, i) => (
        <img
          key={i}
          className={i === current ? "hero-image current" : "hero-image"}
          src={slideOf(it).image}
          alt=""
        />
      ))}

      {!calm && seen && slide.trailer && trailer !== "off" && (
        <Trailer
          key={current}
          video={slide.trailer}
          muted={muted}
          shown={trailer === "playing"}
          onPlaying={() => setTrailer("playing")}
          onEnd={() => goTo((current + 1) % items.length)}
          onError={() => setTrailer("off")}
        />
      )}

      <div className="hero-text" key={current}>
        <h1 dir="auto">{slide.title}</h1>
        {slide.meta && <p className="details-meta">{slide.meta}</p>}
        {slide.plot && (
          <p className="hero-plot" dir="auto">
            {slide.plot}
          </p>
        )}
        <div className="hero-buttons">
          <button className="play" onClick={() => onPlay(item)}>
            ▶ {t("play")}
          </button>
          <button className="hero-info" onClick={() => onInfo(item)}>
            ⓘ {t("moreInfo")}
          </button>
        </div>
      </div>

      {trailer === "playing" && (
        <button
          className="hero-sound"
          onClick={() => setMuted((m) => !m)}
          aria-label={t(muted ? "soundOn" : "soundOff")}
        >
          {muted ? "🔇" : "🔊"}
        </button>
      )}

      {items.length > 1 && (
        <div className="hero-dots">
          {items.map((_, i) => (
            <button
              key={i}
              className={i === current ? "hero-dot current" : "hero-dot"}
              onClick={() => goTo(i)}
              aria-label={t("slide", { n: i + 1 })}
            />
          ))}
        </div>
      )}
    </section>
  );
}

export default Hero;