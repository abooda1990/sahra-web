import { useLayoutEffect, useRef } from "react";

// Spot is where the user was in the list: the page's scroll, and the poster they were on
type Spot = { scrollY: number; id?: string; top: number };

// useReturn brings the user back to where they were after a page opened over the list (details,
// player) closes: the same scroll, and the same poster focused again for a keyboard or a TV
// remote. The list is not on the page while that page is open, so its scroll is lost and its
// posters are new ones afterwards: the spot is kept, and the poster found again by its data-id.
// Call the returned remember() just before opening; open says whether such a page is shown.
export function useReturn(open: boolean) {
  const spot = useRef<Spot | null>(null);

  function remember() {
    const el = document.activeElement as HTMLElement | null;
    spot.current = {
      scrollY: window.scrollY,
      id: el?.dataset.id,
      top: el?.getBoundingClientRect().top ?? 0,
    };
  }

  // before the browser paints the list again, so it never shows at the top first
  useLayoutEffect(() => {
    const s = spot.current;
    if (open || !s) return;
    spot.current = null;
    window.scrollTo(0, s.scrollY);
    if (!s.id) return;

    // the same movie can be in two rows (Continue watching and its genre): the one at the
    // same height on the screen is the one the user was on
    const distance = (el: HTMLElement) =>
      Math.abs(el.getBoundingClientRect().top - s.top);
    const poster = [...document.querySelectorAll<HTMLElement>(`[data-id="${s.id}"]`)]
      .filter((el) => el.getClientRects().length > 0)
      .sort((a, b) => distance(a) - distance(b))[0];
    if (!poster) return;
    poster.focus({ preventScroll: true });
    poster.scrollIntoView({ block: "nearest", inline: "nearest" });
  }, [open]);

  return remember;
}
