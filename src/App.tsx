import { useState } from "react";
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

function App() {
  useSpatialNav();
  const [account, setAccount] = useState<Account | null>(savedAccount);

  const [query , setQuery] = useState("");
    const [section, setSection] = useState<Section>("movies");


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
    return <Login onLogin={signIn} />;
  }
    return (
    <>
      <Nav
        username={account.username}
        section={section}
        onSection={setSection}
        query={query}
        onSearch={setQuery}
        onSignOut={signOut}
      />
      <div className="page">
        <div hidden={section !== "movies"}>
          <Home account={account} query={query} />
        </div>
        <div hidden={section !== "series"}>
          <SeriesHome account={account} query={query} />
        </div>
      </div>
    </>
  );

}

export default App;
