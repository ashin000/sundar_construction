import { useState, useEffect, type FormEvent } from "react";
import { active, previewAllowed } from "@/lib/store";
import { initial } from "../data/seed";
import Admin from "./Admin";
import { LockKeyhole } from "lucide-react";

export default function Login() {
  const db = active();
  const [session, setSession] =
    useState<Awaited<ReturnType<NonNullable<typeof db>["session"]>>>(null);
  const [demo, changeDemo] = useState(false),
    [email, change] = useState(""),
    [password, pass] = useState(""),
    [busy, wait] = useState(!!db),
    [notice, alert] = useState("");
  useEffect(() => {
    if (!db) return;
    db.session()
      .then(setSession)
      .catch(() =>
        alert("No editing access for this account. Check with the site owner."),
      )
      .finally(() => wait(false));
  }, [db]);
  async function login(e: FormEvent) {
    e.preventDefault();
    if (!db) return;
    wait(true);
    alert("");
    try {
      await db.login(email.trim(), password);
      const user = await db.session();
      if (!user) throw Error();
      setSession(user);
      pass("");
    } catch {
      await db.logout().catch(() => {});
      alert("Sign-in failed. Check the credentials and editor access.");
    } finally {
      wait(false);
    }
  }
  async function reset() {
    if (!db || !email.trim()) {
      alert("Enter your email address above.");
      return;
    }
    wait(true);
    try {
      await db.reset(email.trim());
      alert("Check your email for password reset instructions.");
    } catch {
      alert(
        "Could not request a reset. Check your email address and try again.",
      );
    } finally {
      wait(false);
    }
  }
  async function exit() {
    if (db) await db.logout();
    changeDemo(false);
    setSession(null);
    pass("");
    alert("");
  }
  if (db && session)
    return (
      <Admin
        initial={session.site}
        history={session.history}
        rev={session.rev}
        name={session.name}
        signout={exit}
        owner={session.owner}
        manager={session.manager}
      />
    );
  if (!db && demo && previewAllowed())
    return (
      <Admin
        initial={initial}
        history={[]}
        rev={0}
        name="Local preview"
        signout={() => location.assign("/")}
        owner={false}
        manager=""
      />
    );
  return (
    <main className="login">
      <form onSubmit={login}>
        <div className="kicker">Sundar Construction</div>
        <h1>Client login</h1>
        {db ? (
          <>
            <label className="field">
              Email
              <input
                type="email"
                value={email}
                onChange={(e) => change(e.target.value)}
                autoComplete="username"
                required
              />
            </label>
            <label className="field">
              Password
              <input
                type="password"
                value={password}
                onChange={(e) => pass(e.target.value)}
                autoComplete="current-password"
                required
              />
            </label>
            <button disabled={busy} type="submit" className="btn rust">
              <LockKeyhole size={17} />
              Sign in
            </button>
            <button
              type="button"
              disabled={busy}
              className="textLink"
              onClick={reset}
            >
              Reset password
            </button>
          </>
        ) : (
          <>
            <p>Firebase is not connected. Live editing is unavailable.</p>
            {previewAllowed() && (
              <>
                <p>
                  Explore the editor using sample content. Changes disappear on
                  refresh.
                </p>
                <button
                  type="button"
                  className="btn rust"
                  onClick={() => changeDemo(true)}
                >
                  Preview the editor
                </button>
              </>
            )}
          </>
        )}
        {notice && <p role="status">{notice}</p>}
        <a className="textLink" href="/">
          Back to website
        </a>
      </form>
    </main>
  );
}
