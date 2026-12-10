import { useEffect,useState } from "react";
import { LangContext } from "./i18n";
import type { Lang } from "./genres";
import Login from "./Login";
import Home from "./Home";
import type { Account } from "./api";
import Nav, { type Section } from "./Nav";
import SeriesHome from "./SeriesHome";
import { useSpatialNav } from "./useSpatialNav";



// the account is kept in the browser, so a refresh does not sign the user out
const storageKey = "sahra.account";

function savedAccount(): Account | null {
  try {
    const raw = localStorage.getItem(storageKey);
    return raw ? (JSON.parse(raw) as Account) : null;
  } catch {
    return null;
  }
}

const langKey = "sahra.lang" ;

//saveLang is the language picked last time, else the browser' s
function savedLang () : Lang {
  try{
    const saved = localStorage.getItem(langKey);
    if (saved === "en" || saved === "ar") return saved

  }catch{
      // storage blocked: fall back to the browser's language
  }
  return navigator.language.startsWith("ar") ? "ar" : "en" ;
}

function App() {
  useSpatialNav();
  const [account, setAccount] = useState<Account | null>(savedAccount);

  const [query , setQuery] = useState("");
  const [section, setSection] = useState<Section>("movies");
  const [lang , setLang] = useState<Lang>(savedLang)

  useEffect(()=>{
    document.documentElement.lang = lang ;
    document.documentElement.dir = lang === "ar" ? "rtl" : "ltr";
      try {
      localStorage.setItem(langKey, lang);
    } catch {
      // storage blocked: the language is kept until the next refresh
    }
  },[lang]);

  function signIn(acc: Account) {
    try {
      localStorage.setItem(storageKey, JSON.stringify(acc));
    } catch {
      // private mode or storage blocked: the user stays signed in until the next refresh
    }
    setAccount(acc);
  }

  function signOut() {
    try {
      localStorage.removeItem(storageKey);
    } catch {
      // storage blocked: nothing was saved anyway
    }
    setAccount(null);
     setQuery("");

  }

  if (!account) {
    return(
      <LangContext value={lang}>
        <Login onLogin={signIn} />
      </LangContext>
    )
     
  }
    return (
    <LangContext value={lang}>
      <Nav
        username={account.username}
        section={section}
        onSection={setSection}
        query={query}
        onSearch={setQuery}
        onSignOut={signOut}
        onLang={setLang}
      />
      <div className="page">
        <div hidden={section !== "movies"}>
          <Home account={account} query={query} />
        </div>
        <div hidden={section !== "series"}>
          <SeriesHome account={account} query={query} />
        </div>
      </div>
    </LangContext>
  );

}

export default App;
