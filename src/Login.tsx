import { useState, type SubmitEvent } from "react";
import { login, type Account } from "./api";
import { useT } from "./i18n";

type Props = { onLogin: (account: Account) => void };

function Login({ onLogin }: Props) {
  const { t } = useT();
  const [username, setUsername] = useState("");
  const [password, setPassword] = useState("");
  const [error, setError] = useState("");
  const [busy, setBusy] = useState(false);

  async function handleSubmit(e: SubmitEvent<HTMLFormElement>) {
    e.preventDefault();
    setBusy(true);
    setError("");
    try {
      await login({ username, password });
      onLogin({ username, password });
    } catch (err) {
      setError(err instanceof Error ? err.message : "Login failed");
    } finally {
      setBusy(false);
    }
  }

  return (
    <form className="login" onSubmit={handleSubmit}>
      <input
        placeholder={t("username")}
        value={username}
        onChange={(e) => setUsername(e.target.value)}
      />
      <input
        type="password"
        placeholder={t("password")}
        value={password}
        onChange={(e) => setPassword(e.target.value)}
      />
      <button disabled={busy}>{busy ? t("signingIn") : t("signIn")}</button>
      {error && <p>{error}</p>}
    </form>
  );
}

export default Login;
