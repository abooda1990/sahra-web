import { useEffect, useRef, useState } from "react";
import { Film, Languages, LogOut, Search, Tv, type LucideIcon } from "lucide-react";
import { useT } from "./i18n";
import type { Lang } from "./genres";
export type Section = "movies" | "series";

const sections: { id: Section; Icon: LucideIcon }[] = [
  { id: "movies", Icon: Film },
  { id: "series", Icon: Tv },
];

type Props = {
  username: string;
  query: string;
  onSearch: (query: string) => void;
  onSignOut: () => void;
  section: Section;
  onSection: (section: Section) => void;
  onLang: (lang: Lang) => void;
};

// Nav is the app's menu, the same HTML on every screen: the CSS makes it a bar at the bottom on
// touch screens, and with a mouse a thin rail on the left that opens over the page when the
// mouse comes onto it (or the keyboard, or a TV remote, moves into it).
function Nav({
  username,
  query,
  onSearch,
  onSignOut,
  section,
  onSection,
  onLang,
}: Props) {
  const { lang, t } = useT();
  const [searching, setSearching] = useState(false);
  const fieldRef = useRef<HTMLInputElement>(null);

  // on a phone the field is hidden until searching: it can only be focused after that render
  useEffect(() => {
    if (searching) fieldRef.current?.focus();
  }, [searching]);

  function openSearch() {
    setSearching(true);
    fieldRef.current?.focus(); // with a mouse the field is already there
  }

  function signOut() {
    if (window.confirm(t("signOutAsk", { name: username }))) onSignOut();
  }

  return (
    <nav className={searching ? "nav searching" : "nav"}>
      <span className="nav-logo">
       <span className="nav-label">SAHRA</span>
      </span>

      <div className="nav-search">
        <button className="nav-item" onClick={openSearch} aria-label={t("search")}>
          <Search />
          <span className="nav-label">{t("search")}</span>
        </button>
        <input
          ref={fieldRef}
          className="nav-field"
          type="search"
          placeholder={t("search")}
          dir="auto"
          value={query}
          onChange={(e) => onSearch(e.target.value)}
          onBlur={() => {
            if (query === "") setSearching(false);
          }}
        />
      </div>

      {sections.map(({ id, Icon }) => (
        <button
          key={id}
          className={id === section ? "nav-item current" : "nav-item"}
          aria-current={id === section ? "page" : undefined}
          onClick={() => onSection(id)}
        >
          <Icon />
          <span className="nav-label">{t(id)}</span>
        </button>
      ))}
      <button
        className="nav-item"
        onClick={() => onLang(lang === "ar" ? "en" : "ar")}
      >
        <Languages />
        <span className="nav-label">{t("otherLang")}</span>
      </button>

      <button className="nav-item nav-out" onClick={signOut} title={username}>
        <LogOut />
        <span className="nav-label">{t("signOut")}</span>
      </button>
    </nav>
  );
}

export default Nav;
