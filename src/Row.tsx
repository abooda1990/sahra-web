import { useRef, type ReactNode } from "react";
import { useT } from "./i18n";

type Props = {
  title: string;
  children: ReactNode;
  onSeeAll?: () => void;
};

//Row is one category: its name, then its posters side by side

function Row({ title, onSeeAll, children }: Props) {
  const { lang, t } = useT();
  const postersRef = useRef<HTMLDivElement>(null);

  // scroll moves the posters by most of a screen: 1 to the next ones, -1 back. The next ones
  // are to the right in English and to the left in Arabic.
  function scroll(direction: 1 | -1) {
    const posters = postersRef.current;
    if (!posters) return;
    const sign = lang === "ar" ? -1 : 1;
    posters.scrollBy({ left: sign * direction * posters.clientWidth * 0.8 });
  }

  return (
    <section className="row">
      <div className="row-head">
        <h2 dir="auto">{title}</h2>
        {onSeeAll && (
          <button className="see-all" onClick={onSeeAll}>
            {t("seeAll")}
          </button>
        )}
      </div>

      <div className="row-body">
        <button
          className="row-arrow start"
          onClick={() => scroll(-1)}
          aria-label={t("previous")}
        >
          ‹
        </button>
        <div className="row-posters" ref={postersRef}>
          {children}
        </div>
        <button
          className="row-arrow end"
          onClick={() => scroll(1)}
          aria-label={t("next")}
        >
          ›
        </button>
      </div>
    </section>
  );
}

export default Row;
