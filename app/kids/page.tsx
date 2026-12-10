
import Link from "next/link";
import { loginChild } from "./actions";

export default async function KidsPage({
  searchParams,
}: {
  searchParams: Promise<{ error?: string }>;
}) {
  const params = await searchParams;

  return (
    <main className="kids-page">
      <section className="kids-panel">
        <div className="kids-brand">
          🌙 RAMADAN <strong>HEROES ✦</strong>
        </div>

        <p className="kids-eyebrow">WELCOME BACK, LITTLE HERO!</p>

        <h1>Ready for your adventure?</h1>

        <p className="kids-intro">
          Enter your username and secret PIN to continue your Ramadan journey.
        </p>

        {params.error && (
          <div className="error" role="alert">
            {params.error}
          </div>
        )}

        <form action={loginChild} className="kids-login-form">
          <label>
            Your username
            <input
              name="username"
              type="text"
              placeholder="e.g. sophia"
              autoComplete="username"
              autoCapitalize="none"
              minLength={3}
              maxLength={20}
              pattern="[a-zA-Z0-9_]{3,20}"
              required
            />
          </label>

          <label>
            Your 6-digit PIN
            <input
              name="pin"
              type="password"
              placeholder="Enter your PIN"
              inputMode="numeric"
              autoComplete="current-password"
              pattern="[0-9]{6}"
              minLength={6}
              maxLength={6}
              required
            />
          </label>

          <button type="submit" className="wide">
            🌟 Start My Adventure
          </button>
        </form>

        <p className="tiny">
          Ask your parent if you need help with your username or PIN.
        </p>

        <Link href="/login" className="parent-link">
          Parent Space
        </Link>
      </section>
    </main>
  );
}
