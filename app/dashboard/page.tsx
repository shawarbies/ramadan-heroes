
import Link from "next/link";
import { redirect } from "next/navigation";
import { createClient } from "@/lib/supabase/server";
import { logout } from "../actions";
import { makeFamily, addChild } from "./actions";
import SubmitButton from "./submit-button";

export default async function Page({
  searchParams,
}: {
  searchParams: Promise<{ error?: string; message?: string }>;
}) {
  const p = await searchParams;
  const s = await createClient();

  const {
    data: { user },
  } = await s.auth.getUser();

  if (!user) redirect("/login");

  const [{ data: profile }, { data: family }, { data: children }] =
    await Promise.all([
      s
        .from("parent_profiles")
        .select("display_name")
        .eq("id", user.id)
        .maybeSingle(),

      s
        .from("families")
        .select("id,name")
        .eq("created_by", user.id)
        .maybeSingle(),

      s
        .from("child_profiles")
        .select("id,display_name,username,birth_year,avatar,created_at")
        .order("created_at"),
    ]);

  return (
    <main className="dash">
      <header>
        <div className="brand">
          RAMADAN<br />
          <b>HEROES ✦</b>
        </div>

        <form action={logout}>
          <button className="secondary">Sign out</button>
        </form>
      </header>

      <section className="hero">
        <small>PARENT SPACE</small>

        <h1>
          Assalamu Alaikum
          {profile?.display_name ? `, ${profile.display_name}` : ""}!
        </h1>

        <p>Set up your family and welcome your little heroes.</p>
        <span>🌙</span>
      </section>

      {p.error && <aside className="error">{p.error}</aside>}
      {p.message && <aside>{p.message}</aside>}

      {!family ? (
        <section className="card">
          <h2>✨ Create your family space</h2>

          <form action={makeFamily}>
            <label>
              Family name
              <input
                name="familyName"
                required
                maxLength={80}
                placeholder="My Family"
              />
            </label>

            <button>Create family</button>
          </form>
        </section>
      ) : (
        <>
          <section className="card">
            <small>YOUR FAMILY</small>
            <h2>{family.name}</h2>

            <p>
              Add a profile for each child. Each child will have a unique
              username and private six-digit PIN.
            </p>

            <Link href="/kids" className="journey-button">
              🌟 Open Child Login
            </Link>
          </section>

          <section className="card">
            <h2>🌟 Add a little hero</h2>

            <form action={addChild} className="grid">
              <label>
                Child's first name
                <input
                  name="name"
                  required
                  maxLength={40}
                  placeholder="Sophia"
                />
              </label>

              <label>
                Child's username
                <input
                  name="username"
                  type="text"
                  required
                  minLength={3}
                  maxLength={20}
                  pattern="[a-zA-Z0-9_]{3,20}"
                  autoComplete="off"
                  autoCapitalize="none"
                  placeholder="sophia"
                />
              </label>

              <p className="tiny">
                Usernames are unique across Ramadan Heroes. Use 3–20 letters,
                numbers or underscores. Your child will use this username to
                sign in independently.
              </p>

              <label>
                Birth year (optional)
                <input
                  name="year"
                  type="number"
                  min="2000"
                  max={new Date().getFullYear()}
                />
              </label>

              <label>
                Avatar
                <select name="avatar" defaultValue="👧🏻">
                  <option>👧🏻</option>
                  <option>👦🏻</option>
                  <option>🧒🏻</option>
                  <option>🦸🏻‍♀️</option>
                  <option>🦸🏻‍♂️</option>
                  <option>🌟</option>
                </select>
              </label>

              <label>
                6-digit child PIN
                <input
                  name="pin"
                  type="password"
                  inputMode="numeric"
                  pattern="[0-9]{6}"
                  minLength={6}
                  maxLength={6}
                  autoComplete="new-password"
                  required
                />
              </label>

              <SubmitButton />
            </form>

            <p className="tiny">
              Parents can reset a child's PIN. Never reuse a bank or device
              PIN.
            </p>
          </section>

          <section className="card">
            <small>FAMILY MEMBERS</small>
            <h2>Your little heroes ({children?.length ?? 0})</h2>

            <div className="members">
              {children?.map((c) => (
                <article key={c.id}>
                  <b>{c.avatar}</b>
                  <strong>{c.display_name}</strong>
                  <small>@{c.username}</small>
                  <small>{c.birth_year || "Ramadan Hero"}</small>
                </article>
              ))}
            </div>
          </section>
        </>
      )}
    </main>
  );
}
