import { useEffect } from "react";

type Direction = "left" | "right" | "up" | "down";

const directions: Record<string, Direction> = {
  ArrowLeft: "left",
  ArrowRight: "right",
  ArrowUp: "up",
  ArrowDown: "down",
};

// the keys a TV remote sends for Back: Escape on most, BrowserBack or GoBack on some
const backKeys = ["Escape", "BrowserBack", "GoBack"];

// what can get focus. The search field is left out: the menu's search button opens it
const focusable =
  "button:not(:disabled), a[href], input:not(:disabled):not([type='search']), [tabindex]:not([tabindex='-1'])";

// scope is where the user is: a page opened over the rest (the player, the details) or all of it
function scope(): ParentNode {
  return document.querySelector(".player, .details") ?? document;
}

// candidates is everything in the scope that can get focus and is shown (display: none has no box)
function candidates(): HTMLElement[] {
  return [...scope().querySelectorAll<HTMLElement>(focusable)].filter(
    (el) => el.getClientRects().length > 0,
  );
}

function center(el: HTMLElement) {
  const r = el.getBoundingClientRect();
  return { x: r.left + r.width / 2, y: r.top + r.height / 2 };
}

// nearest is the closest element in a direction: how far it is that way plus twice how far it is
// to the side, so the one straight ahead wins over a nearer one off the line
function nearest(from: HTMLElement, dir: Direction, list: HTMLElement[]) {
  const a = center(from);
  let best: HTMLElement | undefined;
  let bestScore = Infinity;
  for (const el of list) {
    if (el === from) continue;
    const b = center(el);
    const dx = b.x - a.x;
    const dy = b.y - a.y;
    const ahead =
      dir === "right" ? dx : dir === "left" ? -dx : dir === "down" ? dy : -dy;
    if (ahead <= 1) continue; // behind it, or on the same line
    const side = dir === "left" || dir === "right" ? Math.abs(dy) : Math.abs(dx);
    const score = ahead + side * 2;
    if (score < bestScore) {
      bestScore = score;
      best = el;
    }
  }
  return best;
}

// firstOnScreen is where to start when nothing has focus yet: the first thing seen on the page
// (not the menu)
function firstOnScreen(list: HTMLElement[]) {
  return list.find((el) => {
    const r = el.getBoundingClientRect();
    return !el.closest(".nav") && r.top >= 0 && r.bottom <= window.innerHeight;
  });
}

// useSpatialNav lets a keyboard or a TV remote move with the arrows to the nearest thing on the
// screen (Enter presses it, as buttons do anyway), and Back closes the page on top
export function useSpatialNav() {
  useEffect(() => {
    function onKey(e: KeyboardEvent) {
      const target = e.target as HTMLElement;
      // the video and the seek bars use the arrows themselves
      if (target instanceof HTMLVideoElement) return;
      const input = target instanceof HTMLInputElement ? target : null;
      if (input?.type === "range") return;

      if (backKeys.includes(e.key)) {
        if (input) return;
        const back = document.querySelector<HTMLElement>(
          ".player-back, .details-back, .grid-back",
        );
        if (back) {
          e.preventDefault();
          back.click();
        }
        return;
      }

      const dir = directions[e.key];
      if (!dir) return;
      // in a text field left and right move the cursor; up and down leave it
      if (input && (dir === "left" || dir === "right")) return;
      e.preventDefault(); // or the page scrolls too

      const list = candidates();
      const from = document.activeElement;
      const next =
        from instanceof HTMLElement && from !== document.body
          ? nearest(from, dir, list)
          : firstOnScreen(list);
      if (!next) return;
      next.focus({ preventScroll: true });
      next.scrollIntoView({ block: "center", inline: "nearest", behavior: "smooth" });
    }

    document.addEventListener("keydown", onKey);
    return () => document.removeEventListener("keydown", onKey);
  }, []);
}
