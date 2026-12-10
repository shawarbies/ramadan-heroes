
import Link from "next/link";
import { cookies } from "next/headers";
import { redirect } from "next/navigation";
import { createClient } from "@/lib/supabase/server";
import { childLogout } from "../actions";

const COOKIE_NAME = "ramadan_child_session";

const tabs = [
  { id: "home", label: "Home", icon: "🏠" },
  { id: "tasks", label: "Tasks", icon: "☑️" },
  { id: "ramadan", label: "Ramadan", icon: "🌙" },
  { id: "rewards", label: "Rewards", icon: "🎁" },
  { id: "profile", label: "Profile", icon: "👤" },
];

const comingSoon: Record<string, { title: string; description: string; icon: string }> = {
  tasks: {
    title: "Today's Tasks",
    description: "Prayers, Quran, Duas and good deeds will appear here.",
    icon: "⭐",
  },
  ramadan: {
    title: "Ramadan Journey",
    description: "Your Ramadan calendar and daily challenges are coming soon.",
    icon: "🌙",
  },
  rewards: {
    title: "My Rewards",
    description: "Collect stars and exchange them for exciting rewards.",
    icon: "🏆",
  },
  profile: {
    title: "My Hero Profile",
    description: "Your avatar, achievements and personal progress will appear here.",
    icon: "🦸",
  },
};

type ChildHomeProps = {
  searchParams: Promise<{ tab?: string }>;
};

export default async function ChildHome({ searchParams }: ChildHomeProps) {
  const { tab: requestedTab } = await searchParams;
  const activeTab = tabs.some((tab) => tab.id === requestedTab)
    ? requestedTab!
    : "home";

  const jar = await cookies();
  const token = jar.get(COOKIE_NAME)?.value;

  if (!token) redirect("/kids");

  const supabase = await createClient();

  const { data, error } = await supabase.rpc("get_child_session", {
    p_token: token,
  });

  const child = Array.isArray(data) ? data[0] : data;

  if (error || !child) redirect("/kids");

  const firstName = child.display_name?.trim().split(" ")[0] || "Hero";

  return (
    <main className="hero-app">
      <div className="hero-app-shell">
        <header className="hero-topbar">
          <Link href="/kids/home" className="hero-brand">
            <span>🌙</span>
            <span>RAMADAN <strong>HEROES</strong><i> ✦</i></span>
          </Link>

          <form action={childLogout}>
            <button className="hero-exit" type="submit">Exit</button>
          </form>
        </header>

        {activeTab === "home" ? (
          <>
            <section className="hero-home-welcome">
              <div className="hero-welcome-top">
                <div className="hero-avatar">{child.avatar || "🦸"}</div>
                <div>
                  <p className="hero-eyebrow">ASSALAMU ALAIKUM,</p>
                  <h1>{firstName}! 👋</h1>
                  <p className="hero-subtitle">Ready for your next adventure?</p>
                </div>
                <span className="hero-bell">🔔</span>
              </div>

              <div className="hero-level-card">
                <div className="hero-level-icon">⭐</div>
                <div className="hero-level-info">
                  <strong>Level 1 · Little Hero</strong>
                  <span>0 / 1,000 points to the next level</span>
                  <div className="hero-progress-track">
                    <div className="hero-progress-fill" />
                  </div>
                </div>
              </div>
            </section>

            <section className="hero-stat-grid">
              <article className="hero-stat-card hero-stat-purple">
                <span>⭐</span>
                <strong>0</strong>
                <small>My Stars</small>
              </article>
              <article className="hero-stat-card hero-stat-gold">
                <span>🔥</span>
                <strong>0</strong>
                <small>Day Streak</small>
              </article>
              <article className="hero-stat-card hero-stat-green">
                <span>🏆</span>
                <strong>0</strong>
                <small>My Badges</small>
              </article>
            </section>

            <section className="hero-today-card">
              <div className="hero-section-heading">
                <div>
                  <p className="hero-eyebrow">YOUR DAILY MISSION</p>
                  <h2>Today&apos;s Progress</h2>
                </div>
                <span className="hero-progress-count">0 / 6</span>
              </div>

              <div className="hero-progress-track hero-today-track">
                <div className="hero-progress-fill" />
              </div>
              <p className="hero-muted">Complete your activities and earn stars!</p>

              <div className="hero-activity-list">
                <div className="hero-activity-row">
                  <span>🕌</span><div><strong>Daily prayers</strong><small>Build your prayer habit</small></div><b>+50 ⭐</b>
                </div>
                <div className="hero-activity-row">
                  <span>📖</span><div><strong>Quran time</strong><small>Read and learn a little</small></div><b>+30 ⭐</b>
                </div>
                <div className="hero-activity-row">
                  <span>🤲</span><div><strong>Dua & Azkar</strong><small>Remember Allah</small></div><b>+20 ⭐</b>
                </div>
                <div className="hero-activity-row">
                  <span>❤️</span><div><strong>Good deeds</strong><small>Do something kind today</small></div><b>+20 ⭐</b>
                </div>
              </div>

              <p className="hero-demo-note">
                Preview only — task completion and points will be activated in the next step.
              </p>
            </section>

            <section className="hero-journey-banner">
              <span>🌙</span>
              <div>
                <h2>Your Ramadan adventure awaits!</h2>
                <p>Every good deed is a step on your journey. Keep shining, little hero!</p>
              </div>
            </section>
          </>
        ) : (
          <section className="hero-coming-card">
            <div className="hero-coming-icon">{comingSoon[activeTab].icon}</div>
            <p className="hero-eyebrow">YOUR RAMADAN ADVENTURE</p>
            <h1>{comingSoon[activeTab].title}</h1>
            <p>{comingSoon[activeTab].description}</p>
            <span className="hero-coming-label">✨ COMING SOON ✨</span>
            <Link href="/kids/home?tab=home" className="hero-back-home">
              ← Back to Home
            </Link>
          </section>
        )}

        <nav className="hero-bottom-nav" aria-label="Child navigation">
          {tabs.map((tab) => (
            <Link
              key={tab.id}
              href={`/kids/home?tab=${tab.id}`}
              className={`hero-nav-item ${activeTab === tab.id ? "active" : ""}`}
              aria-current={activeTab === tab.id ? "page" : undefined}
            >
              <span>{tab.icon}</span>
              <small>{tab.label}</small>
            </Link>
          ))}
        </nav>
      </div>
    </main>
  );
}
