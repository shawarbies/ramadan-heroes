
import { cookies } from "next/headers";
import { redirect } from "next/navigation";
import { createClient } from "@/lib/supabase/server";
import { childLogout } from "../actions";

const COOKIE_NAME = "ramadan_child_session";

export default async function ChildHome() {
  const jar = await cookies();
  const token = jar.get(COOKIE_NAME)?.value;

  if (!token) redirect("/kids");

  const supabase = await createClient();

  const { data, error } = await supabase.rpc(
    "get_child_session",
    { p_token: token }
  );

  const child = Array.isArray(data) ? data[0] : data;

  if (error || !child) redirect("/kids");

  return (
    <main className="kids-page">
      <section className="child-dashboard">
        <header className="child-header">
          <div className="kids-brand">
            🌙 RAMADAN <strong>HEROES ✦</strong>
          </div>

          <form action={childLogout}>
            <button className="child-exit">Exit</button>
          </form>
        </header>

        <section className="child-welcome">
          <span className="child-big-avatar">{child.avatar}</span>
          <p className="kids-eyebrow">YOUR RAMADAN ADVENTURE</p>
          <h1>Assalamu Alaikum, {child.display_name}!</h1>
          <p>Welcome back, little hero! 🌟</p>
        </section>

        <section className="child-stats">
          <article>
            <span>⭐</span>
            <strong>0</strong>
            <small>My Stars</small>
          </article>

          <article>
            <span>🔥</span>
            <strong>0</strong>
            <small>Day Streak</small>
          </article>

          <article>
            <span>🏆</span>
            <strong>0</strong>
            <small>My Badges</small>
          </article>
        </section>

        <section className="child-journey">
          <h2>🌙 Your journey starts here!</h2>
          <p>
            Your daily Ramadan activities and rewards will appear here.
          </p>

          <div className="coming-soon">
            <span>📖</span>
            <div>
              <strong>Daily good deeds</strong>
              <small>Coming in the next development step</small>
            </div>
          </div>

          <div className="coming-soon">
            <span>🤲</span>
            <div>
              <strong>My prayers and duas</strong>
              <small>Coming in the next development step</small>
            </div>
          </div>

          <div className="coming-soon">
            <span>🎁</span>
            <div>
              <strong>My rewards</strong>
              <small>Coming in the next development step</small>
            </div>
          </div>
        </section>
      </section>
    </main>
  );
}
