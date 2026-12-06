import { useEffect, useRef } from "react";

// the parts of YouTube's IFrame Player API this file uses
type Player = { destroy(): void; mute(): void; unMute(): void };

type YouTube = {
  Player: new (
    element: HTMLElement,
    options: {
      videoId: string;
      host: string;
      playerVars: Record<string, number>;
      events: {
        onReady: (e: { target: Player }) => void;
        onStateChange: (e: { data: number }) => void;
        onError: () => void;
      };
    },
  ) => Player;
};

declare global {
  interface Window {
    YT?: YouTube;
    onYouTubeIframeAPIReady?: () => void;
  }
}

// YouTube's player states this file cares about
const ended = 0;
const playing = 1;

let youtube: Promise<YouTube> | null = null;

// loadYouTube adds YouTube's script once: every trailer after the first gets the same promise.
// When the script is blocked (an ad blocker), it fails and the next trailer tries again.
function loadYouTube(): Promise<YouTube> {
  youtube ??= new Promise((resolve, reject) => {
    window.onYouTubeIframeAPIReady = () => resolve(window.YT as YouTube);
    const script = document.createElement("script");
    script.src = "https://www.youtube.com/iframe_api";
    script.onerror = () => {
      youtube = null;
      reject(new Error("YouTube is blocked"));
    };
    document.head.append(script);
  });
  return youtube;
}

// videoId takes what the provider gives ("M0ctRGnHbrs" or a full link) and returns the
// 11-letter id, "" when there is none
function videoId(value: string): string {
  return value.match(/(?:v=|youtu\.be\/|embed\/|^)([\w-]{11})(?![\w-])/)?.[1] ?? "";
}

type Props = {
  video: string;
  muted: boolean;
  shown: boolean;
  onPlaying: () => void;
  onEnd: () => void;
  onError: () => void;
};

// Trailer plays a YouTube video with no controls behind the hero's text. It tells the hero when
// it really plays, ends, or cannot play (removed, or its owner does not allow it outside YouTube).
function Trailer({ video, muted, shown, onPlaying, onEnd, onError }: Props) {
  const boxRef = useRef<HTMLDivElement>(null);
  const playerRef = useRef<Player | null>(null);
  const mutedRef = useRef(muted);

  // the newest callbacks: the player is made once per video but must always call the current ones
  const events = useRef({ onPlaying, onEnd, onError });
  useEffect(() => {
    events.current = { onPlaying, onEnd, onError };
  });

  useEffect(() => {
    const box = boxRef.current;
    if (!box) return;
    const id = videoId(video);
    if (!id) {
      events.current.onError();
      return;
    }

    let player: Player | null = null;
    let cancelled = false;
    loadYouTube()
      .then((YT) => {
        if (cancelled) return;
        // YouTube replaces the element it gets with its iframe: give it one React does not own
        const target = document.createElement("div");
        box.append(target);
        player = new YT.Player(target, {
          videoId: id,
          host: "https://www.youtube-nocookie.com",
          playerVars: {
            autoplay: 1,
            mute: 1, // browsers only start a video by themselves when it is muted
            controls: 0,
            disablekb: 1,
            playsinline: 1,
            rel: 0,
            iv_load_policy: 3,
          },
          events: {
            onReady: (e) => {
              playerRef.current = e.target;
              if (!mutedRef.current) e.target.unMute();
            },
            onStateChange: (e) => {
              if (e.data === playing) events.current.onPlaying();
              if (e.data === ended) events.current.onEnd();
            },
            onError: () => events.current.onError(),
          },
        });
      })
      .catch(() => events.current.onError());

    return () => {
      cancelled = true;
      player?.destroy();
      playerRef.current = null;
      box.replaceChildren();
    };
  }, [video]);

  useEffect(() => {
    mutedRef.current = muted;
    const player = playerRef.current;
    if (!player) return;
    if (muted) player.mute();
    else player.unMute();
  }, [muted]);

  return <div ref={boxRef} className={shown ? "hero-trailer shown" : "hero-trailer"} />;
}

export default Trailer;