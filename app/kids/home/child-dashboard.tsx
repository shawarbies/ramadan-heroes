
"use client";

import Link from "next/link";
import { useState, useTransition } from "react";
import { childLogout, completeChildTask } from "../actions";
import { useLanguage } from "@/app/language-provider";

type Task = {
  task_id: string;
  task_key: string;
  category: string;
  title: string;
  description: string;
  icon: string;
  points: number;
  completed: boolean;
};

type Props = {
  child: {
    display_name: string;
    avatar: string;
  };
  tasks: Task[];
  initialStars: number;
  initialCompleted: number;
  totalTasks: number;
};

const tabs = [
  { id: "home", label: "Home", arLabel: "الرئيسية", icon: "🏠" },
  { id: "tasks", label: "Tasks", arLabel: "المهام", icon: "☑️" },
  { id: "ramadan", label: "Ramadan", arLabel: "رمضان", icon: "🌙" },
  { id: "rewards", label: "Rewards", arLabel: "المكافآت", icon: "🎁" },
  { id: "profile", label: "Profile", arLabel: "ملفي", icon: "👤" },
];

const categories = [
  { id: "all", label: "All Tasks", arLabel: "كل المهام", icon: "✨" },
  { id: "prayers", label: "Prayers", arLabel: "الصلوات", icon: "🕌" },
  { id: "quran", label: "Quran", arLabel: "القرآن", icon: "📖" },
  { id: "dua_azkar", label: "Dua & Azkar", arLabel: "الدعاء والأذكار", icon: "🤲" },
  { id: "good_deeds", label: "Good Deeds", arLabel: "الأعمال الصالحة", icon: "❤️" },
];

const comingSoon: Record<string, { title: string; arTitle: string; description: string; arDescription: string; icon: string }> = {
  ramadan: {
    title: "Ramadan Journey",
    arTitle: "رحلتي الرمضانية",
    description: "Your Ramadan calendar and daily challenges are coming soon.",
    arDescription: "تقويم رمضان والتحديات اليومية قريباً.",
    icon: "🌙",
  },
  rewards: {
    title: "My Rewards",
    arTitle: "مكافآتي",
    description: "Collect stars and exchange them for exciting rewards.",
    arDescription: "اجمع النجوم واستبدلها بمكافآت رائعة.",
    icon: "🏆",
  },
  profile: {
    title: "My Hero Profile",
    arTitle: "ملف البطل الخاص بي",
    description: "Your avatar, achievements and personal progress will appear here.",
    arDescription: "ستظهر صورتك وإنجازاتك وتقدمك الشخصي هنا.",
    icon: "🦸",
  },
};

const taskTranslations: Record<
  string,
  { title: string; description: string }
> = {
  fajr: { title: "صلاة الفجر", description: "أدّ صلاة الفجر في وقتها." },
  dhuhr: { title: "صلاة الظهر", description: "أدّ صلاة الظهر في وقتها." },
  asr: { title: "صلاة العصر", description: "أدّ صلاة العصر في وقتها." },
  maghrib: { title: "صلاة المغرب", description: "أدّ صلاة المغرب في وقتها." },
  isha: { title: "صلاة العشاء", description: "أدّ صلاة العشاء في وقتها." },
  read_quran: { title: "قراءة القرآن", description: "اقرأ بعض الآيات من القرآن الكريم." },
  memorize_verse: { title: "حفظ آية", description: "احفظ آية جديدة من القرآن." },
  morning_azkar: { title: "أذكار الصباح", description: "اقرأ أذكار الصباح." },
  evening_azkar: { title: "أذكار المساء", description: "اقرأ أذكار المساء." },
  daily_dua: { title: "دعاء اليوم", description: "احفظ أو اقرأ دعاءً اليوم." },
  help_parents: { title: "مساعدة الوالدين", description: "ساعد والديك في شيء اليوم." },
  show_kindness: { title: "كن لطيفاً", description: "قم بعمل لطيف لشخص آخر." },
  give_charity: { title: "تصدّق", description: "قدّم صدقة ولو بشيء بسيط." },
};

export default function ChildDashboard({
  child,
  tasks: initialTasks,
  initialStars,
  initialCompleted,
  totalTasks,
}: Props) {
  const { language } = useLanguage();
  const ar = language === "ar";
  const [tasks, setTasks] = useState(initialTasks);
  const [stars, setStars] = useState(initialStars);
  const [completedToday, setCompletedToday] = useState(initialCompleted);
  const [activeTab, setActiveTab] = useState("home");
  const [activeCategory, setActiveCategory] = useState("all");
  const [notice, setNotice] = useState("");
  const [isPending, startTransition] = useTransition();

  const firstName = child.display_name?.trim().split(" ")[0] || "Hero";

  const filteredTasks = tasks.filter(
    (task) =>
      activeCategory === "all" || task.category === activeCategory
  );

  const groupedTasks = categories
    .filter((category) => category.id !== "all")
    .map((category) => ({
      ...category,
      tasks: filteredTasks.filter((task) => task.category === category.id),
    }))
    .filter((category) => category.tasks.length > 0);

  const progress = totalTasks
    ? Math.round((completedToday / totalTasks) * 100)
    : 0;

  function handleComplete(task: Task) {
    if (task.completed || isPending) return;

    setNotice("");

    startTransition(async () => {
      const result = await completeChildTask(task.task_id);

      if (!result.success) {
        setNotice(result.message);
        return;
      }

      setTasks((current) =>
        current.map((item) =>
          item.task_id === task.task_id
            ? { ...item, completed: true }
            : item
        )
      );

      setStars(result.totalStars);
      setCompletedToday(result.completedToday);
      setNotice(`Amazing! You earned ${result.pointsAwarded} stars! ⭐`);
    });
  }

  return (
    <main className="hero-app">
      <div className="hero-app-shell">
        <header className="hero-topbar">
          <Link href="/kids/home" className="hero-brand">
            <span>🌙</span>
            <span>RAMADAN <strong>HEROES</strong><i> ✦</i></span>
          </Link>

          <form action={childLogout}>
            <button className="hero-exit" type="submit">
              Exit
            </button>
          </form>
        </header>

        {activeTab === "home" && (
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
                  <span>{stars.toLocaleString()} stars earned</span>
                  <div className="hero-progress-track">
                    <div
                      className="hero-progress-fill"
                      style={{ width: `${Math.min((stars % 1000) / 10, 100)}%` }}
                    />
                  </div>
                </div>
              </div>
            </section>

            <section className="hero-stat-grid">
              <article className="hero-stat-card hero-stat-purple">
                <span>⭐</span>
                <strong>{stars}</strong>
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
                <span className="hero-progress-count">
                  {completedToday} / {totalTasks}
                </span>
              </div>

              <div className="hero-progress-track hero-today-track">
                <div
                  className="hero-progress-fill"
                  style={{ width: `${progress}%` }}
                />
              </div>

              <p className="hero-muted">
                {completedToday === totalTasks
                  ? "Amazing! You completed all today's activities! 🎉"
                  : "Keep going, little hero. Every good deed counts!"}
              </p>

              <button
                className="hero-back-home"
                onClick={() => setActiveTab("tasks")}
              >
                Explore Today&apos;s Tasks →
              </button>
            </section>

            <section className="hero-journey-banner">
              <span>🌙</span>
              <div>
                <h2>Your Ramadan adventure awaits!</h2>
                <p>Every good deed is a step on your journey. Keep shining, little hero!</p>
              </div>
            </section>
          </>
        )}

        {activeTab === "tasks" && (
          <section className="hero-tasks-page">
            <div className="hero-tasks-heading">
              <p className="hero-eyebrow">YOUR DAILY MISSION</p>
              <h1>Today&apos;s Tasks ⭐</h1>
              <p>Complete activities and earn stars!</p>
            </div>

            <div className="hero-task-summary">
              <div>
                <strong>{completedToday} / {totalTasks}</strong>
                <small>Tasks completed today</small>
              </div>
              <div>
                <strong>⭐ {stars}</strong>
                <small>Total stars earned</small>
              </div>
            </div>

            <div className="hero-progress-track hero-today-track">
              <div
                className="hero-progress-fill"
                style={{ width: `${progress}%` }}
              />
            </div>

            <div className="hero-category-filter">
              {categories.map((category) => (
                <button
                  key={category.id}
                  type="button"
                  className={`hero-category-chip ${
                    activeCategory === category.id ? "selected" : ""
                  }`}
                  onClick={() => setActiveCategory(category.id)}
                >
                  {category.icon} {category.label}
                </button>
              ))}
            </div>

            {notice && (
              <div className="hero-task-notice" role="status">
                {notice}
              </div>
            )}

            {groupedTasks.map((group) => (
              <section className="hero-task-group" key={group.id}>
                <h2>{group.icon} {group.label}</h2>

                <div className="hero-task-list">
                  {group.tasks.map((task) => (
                    <article
                      className={`hero-task-card ${
                        task.completed ? "completed" : ""
                      }`}
                      key={task.task_id}
                    >
                      <span className="hero-task-icon">{task.icon}</span>

                      <div className="hero-task-details">
                        <strong>{task.title}</strong>
                        <small>{task.description}</small>
                        <b>+{task.points} ⭐</b>
                      </div>

                      <button
                        type="button"
                        className={`hero-task-button ${
                          task.completed ? "done" : ""
                        }`}
                        disabled={task.completed || isPending}
                        onClick={() => handleComplete(task)}
                      >
                        {task.completed ? "✓ Done" : isPending ? "..." : "Complete"}
                      </button>
                    </article>
                  ))}
                </div>
              </section>
            ))}

            {tasks.length === 0 && (
              <p className="hero-muted">No activities are available right now.</p>
            )}

            <p className="hero-demo-note">
              Each activity can earn stars once per day.
            </p>
          </section>
        )}

        {activeTab !== "home" && activeTab !== "tasks" && (
          <section className="hero-coming-card">
            <div className="hero-coming-icon">
              {comingSoon[activeTab].icon}
            </div>
            <p className="hero-eyebrow">YOUR RAMADAN ADVENTURE</p>
            <h1>{comingSoon[activeTab].title}</h1>
            <p>{comingSoon[activeTab].description}</p>
            <span className="hero-coming-label">✨ COMING SOON ✨</span>
            <button
              className="hero-back-home"
              onClick={() => setActiveTab("home")}
            >
              ← Back to Home
            </button>
          </section>
        )}

        <nav className="hero-bottom-nav" aria-label="Child navigation">
          {tabs.map((tab) => (
            <button
              key={tab.id}
              type="button"
              onClick={() => {
                setActiveTab(tab.id);
                setNotice("");
              }}
              className={`hero-nav-item ${
                activeTab === tab.id ? "active" : ""
              }`}
            >
              <span>{tab.icon}</span>
              <small>{tab.label}</small>
            </button>
          ))}
        </nav>
      </div>
    </main>
  );
}
