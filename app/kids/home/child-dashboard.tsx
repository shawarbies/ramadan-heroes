
"use client";

import Link from "next/link";
import { useEffect, useState, useTransition } from "react";
import {
  childLogout,
  completeChildTask,
  getDailyChallenge,
  submitDailyChallengeAnswer,
  getChildRewardDashboard,
  requestChildReward,
  getChildProfileDashboard,
  updateChildAvatar,
  getChildStreakStatus,
  getCompetitionLeaderboard,
} from "../actions";
import { useLanguage } from "@/app/language-provider";
import HeroAvatar from "@/components/hero-avatar";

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

type ChallengeOption = {
  id: "a" | "b" | "c" | "d";
  en: string;
  ar: string;
};

type ChallengeQuestion = {
  questionId: string;
  category: string;
  questionEn: string;
  questionAr: string;
  options: ChallengeOption[];
  alreadyAnswered: boolean;
};

type ChallengeFeedback = {
  isCorrect: boolean;
  pointsAwarded: number;
  correctOption: string;
  explanationEn: string;
  explanationAr: string;
};

type ChildReward = {
  rewardId: string;
  rewardKey: string;
  nameEn: string;
  nameAr: string;
  descriptionEn: string;
  descriptionAr: string;
  starsRequired: number;
  icon: string;
  totalEarned: number;
  totalSpent: number;
  reservedStars: number;
  availableStars: number;
  canRedeem: boolean;
  pendingCount: number;
};

type ChildProfile = {
  displayName: string;
  avatar: string;
  createdAt: string;
  tasksCompleted: number;
  taskStars: number;
  quizQuestionsAnswered: number;
  correctAnswers: number;
  quizStars: number;
  totalActivities: number;
  activeDays: number;
  totalEarned: number;
};

type CompetitionEntry = {
  rank: number;
  nickname: string;
  avatar: string;
  stars: number;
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
  { id: "ramadan", label: "Ramadan", arLabel: "رمضان", icon: "🌙" },
  { id: "prayers", label: "Prayers", arLabel: "الصلوات", icon: "🕌" },
  { id: "quran", label: "Quran", arLabel: "القرآن", icon: "📖" },
  { id: "dua_azkar", label: "Dua & Azkar", arLabel: "الدعاء والأذكار", icon: "🤲" },
  { id: "good_deeds", label: "Good Deeds", arLabel: "الأعمال الصالحة", icon: "❤️" },
];

const taskTranslations: Record<
  string,
  { title: string; description: string }
> = {
  fajr: {
    title: "صلاة الفجر",
    description: "أدّ صلاة الفجر في وقتها.",
  },
  dhuhr: {
    title: "صلاة الظهر",
    description: "أدّ صلاة الظهر في وقتها.",
  },
  asr: {
    title: "صلاة العصر",
    description: "أدّ صلاة العصر في وقتها.",
  },
  maghrib: {
    title: "صلاة المغرب",
    description: "أدّ صلاة المغرب في وقتها.",
  },
  isha: {
    title: "صلاة العشاء",
    description: "أدّ صلاة العشاء في وقتها.",
  },
  read_quran: {
    title: "قراءة القرآن",
    description: "اقرأ بعض الآيات من القرآن الكريم.",
  },
  memorize_verse: {
    title: "حفظ آية",
    description: "احفظ آية جديدة من القرآن.",
  },
  morning_azkar: {
    title: "أذكار الصباح",
    description: "اقرأ أذكار الصباح.",
  },
  evening_azkar: {
    title: "أذكار المساء",
    description: "اقرأ أذكار المساء.",
  },
  daily_dua: {
    title: "دعاء اليوم",
    description: "احفظ أو اقرأ دعاءً اليوم.",
  },
  help_parents: {
    title: "مساعدة الوالدين",
    description: "ساعد والديك في شيء اليوم.",
  },
  kindness: {
    title: "كن لطيفاً",
    description: "قم بعمل لطيف لشخص آخر.",
  },
  charity: {
    title: "تصدّق",
    description: "قدّم صدقة ولو بشيء بسيط.",
  },
  fasting: {
    title: "إكمال الصيام",
    description: "أكمل صيامك حتى أذان المغرب.",
  },
  help_iftar: {
    title: "ساعد في تجهيز الإفطار",
    description:
      "ساعد في تحضير أو تقديم وجبة الإفطار لعائلتك أو لشخص محتاج.",
  },
  call_relatives: {
    title: "تواصل مع عائلتي",
    description:
      "اتصل بجدك أو جدتك، أو زر أقاربك، أو أرسل لهم رسالة لطيفة لتخبرهم أنك تهتم بهم.",
  },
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

  const [challengeQuestions, setChallengeQuestions] = useState<
    ChallengeQuestion[]
  >([]);
  const [challengeDay, setChallengeDay] = useState<number | null>(null);
  const [challengeLoaded, setChallengeLoaded] = useState(false);
  const [challengeError, setChallengeError] = useState("");
  const [currentQuestionIndex, setCurrentQuestionIndex] = useState(0);
  const [challengeFeedback, setChallengeFeedback] =
    useState<ChallengeFeedback | null>(null);
  const [selectedOption, setSelectedOption] = useState<string | null>(null);
  const [challengeSubmitting, setChallengeSubmitting] = useState(false);

  const [rewards, setRewards] = useState<ChildReward[]>([]);
  const [rewardsLoaded, setRewardsLoaded] = useState(false);
  const [rewardsLoading, setRewardsLoading] = useState(false);
  const [rewardsError, setRewardsError] = useState("");
  const [availableStars, setAvailableStars] = useState(0);
  const [rewardSubmitting, setRewardSubmitting] = useState(false);

  const [profile, setProfile] = useState<ChildProfile | null>(null);
  const [profileLoaded, setProfileLoaded] = useState(false);
  const [profileLoading, setProfileLoading] = useState(false);
  const [profileError, setProfileError] = useState("");
  const [avatarSubmitting, setAvatarSubmitting] = useState(false);
  const [avatarPickerOpen, setAvatarPickerOpen] = useState(false);
  const [selectedAvatar, setSelectedAvatar] = useState(child.avatar);
  const [currentAvatar, setCurrentAvatar] = useState(child.avatar);
  const [profileNotice, setProfileNotice] = useState("");

  // Competition leaderboard
  const [competitionType, setCompetitionType] = useState<"global" | "ramadan">("global");
  const [competitionEntries, setCompetitionEntries] = useState<CompetitionEntry[]>([]);
  const [competitionLoaded, setCompetitionLoaded] = useState(false);
  const [competitionLoading, setCompetitionLoading] = useState(false);
  const [competitionError, setCompetitionError] = useState("");

  // Child streak
  const [dayStreak, setDayStreak] = useState(0);
  const [streakLoaded, setStreakLoaded] = useState(false);

  const firstName = child.display_name?.trim().split(" ")[0] || "Hero";

  const filteredTasks = tasks.filter(
    (task) =>
      activeCategory === "all" || task.category === activeCategory
  );

  const groupedTasks = categories
    .filter((category) => category.id !== "all")
    .map((category) => ({
      ...category,
      tasks: filteredTasks.filter(
        (task) => task.category === category.id
      ),
    }))
    .filter((category) => category.tasks.length > 0);

  const progress = totalTasks
    ? Math.round((completedToday / totalTasks) * 100)
    : 0;

  const answeredQuestions = challengeQuestions.filter(
    (question) => question.alreadyAnswered
  ).length;

  const currentQuestion = challengeQuestions[currentQuestionIndex];

  const allQuestionsAnswered =
    challengeLoaded &&
    challengeQuestions.length > 0 &&
    answeredQuestions === challengeQuestions.length;

  // Load the child's current consecutive activity streak.
  async function loadChildStreakStatus() {
    try {
      const result = await getChildStreakStatus();

      if (result.success) {
        setDayStreak(result.dayStreak);
        setStreakLoaded(true);
      }
    } catch (error) {
      console.error("Unable to load child streak:", error);
    }
  }

  // Load the streak when the dashboard opens.
  useEffect(() => {
    void loadChildStreakStatus();
  }, []);

  function loadDailyChallenge() {
    if (challengeLoaded || isPending) return;

    setChallengeError("");

    startTransition(async () => {
      const result = await getDailyChallenge();

      if (!result.success) {
        setChallengeError(
          result.message ||
            (ar
              ? "تعذّر تحميل التحدي اليومي."
              : "Unable to load today's challenge.")
        );
        return;
      }

      const questions = result.questions as ChallengeQuestion[];

      setChallengeQuestions(questions);
      setChallengeDay(result.challengeDay);
      setChallengeLoaded(true);

      const firstUnanswered = questions.findIndex(
        (question) => !question.alreadyAnswered
      );

      setCurrentQuestionIndex(
        firstUnanswered === -1 ? 0 : firstUnanswered
      );

      setChallengeFeedback(null);
      setSelectedOption(null);
    });
  }

  async function loadChildRewards(forceRefresh = false) {
    if ((!forceRefresh && rewardsLoaded) || rewardsLoading) return;

    setRewardsLoading(true);
    setRewardsError("");

    try {
      const result = await getChildRewardDashboard();

      if (!result.success) {
        setRewardsError(
          result.message ||
            (ar ? "تعذّر تحميل المكافآت." : "Unable to load rewards.")
        );
        return;
      }

      const loadedRewards = result.rewards as ChildReward[];

      setRewards(loadedRewards);
      setAvailableStars(loadedRewards[0]?.availableStars ?? 0);
      setRewardsLoaded(true);
    } catch {
      setRewardsError(
        ar
          ? "حدث خطأ أثناء تحميل المكافآت."
          : "Something went wrong while loading rewards."
      );
    } finally {
      setRewardsLoading(false);
    }
  }

  async function loadChildProfile(forceRefresh = false) {
    if ((!forceRefresh && profileLoaded) || profileLoading) return;

    setProfileLoading(true);
    setProfileError("");

    try {
      const result = await getChildProfileDashboard();

      if (!result.success || !result.profile) {
        setProfileError(
          result.message ||
            (ar ? "تعذّر تحميل ملفك الشخصي." : "Unable to load your profile.")
        );
        return;
      }

      const loadedProfile = result.profile as ChildProfile;
      setProfile(loadedProfile);
      setSelectedAvatar(loadedProfile.avatar);
      setCurrentAvatar(loadedProfile.avatar);
      setProfileLoaded(true);
    } catch {
      setProfileError(
        ar
          ? "حدث خطأ أثناء تحميل ملفك الشخصي."
          : "Something went wrong while loading your profile."
      );
    } finally {
      setProfileLoading(false);
    }
  }

  async function handleSaveAvatar() {
    if (
      !selectedAvatar ||
      selectedAvatar === currentAvatar ||
      avatarSubmitting
    ) {
      setAvatarPickerOpen(false);
      return;
    }

    setAvatarSubmitting(true);
    setProfileNotice("");
    setProfileError("");

    try {
      const result = await updateChildAvatar(selectedAvatar);

      if (!result.success) {
        setProfileError(
          result.message ||
            (ar
              ? "تعذّر تحديث الصورة. حاول مرة أخرى."
              : "Unable to update your avatar. Please try again.")
        );
        return;
      }

      setCurrentAvatar(selectedAvatar);
      setProfile((current) =>
        current ? { ...current, avatar: selectedAvatar } : current
      );
      setAvatarPickerOpen(false);
      setProfileNotice(
        ar
          ? "🎉 تم تحديث بطلك بنجاح!"
          : "🎉 Your hero avatar has been updated!"
      );
    } catch {
      setProfileError(
        ar
          ? "حدث خطأ أثناء تحديث الصورة."
          : "Something went wrong while updating your avatar."
      );
    } finally {
      setAvatarSubmitting(false);
    }
  }

  // Load the spendable balance on the Home screen as soon as the dashboard opens.
  useEffect(() => {
    void loadChildRewards();
  }, []);

  async function handleRequestReward(reward: ChildReward) {
    if (!reward.canRedeem || rewardSubmitting) return;

    setRewardSubmitting(true);
    setRewardsError("");

    try {
      const result = await requestChildReward(reward.rewardId);

      if (!result.success) {
        setRewardsError(
          result.message ||
            (ar ? "تعذّر طلب المكافأة." : "Unable to request this reward.")
        );
        return;
      }

      const newBalance = Number(result.availableStars || 0);
      setAvailableStars(newBalance);

      setRewards((current) =>
        current.map((item) => ({
          ...item,
          availableStars: newBalance,
          pendingCount:
            item.pendingCount + (item.rewardId === reward.rewardId ? 1 : 0),
          canRedeem: newBalance >= item.starsRequired,
        }))
      );

      setRewardsError(
        ar
          ? "🎉 تم إرسال طلب المكافأة إلى والديك بنجاح!"
          : "🎉 Your reward request has been sent to your parents!"
      );
    } catch {
      setRewardsError(
        ar ? "حدث خطأ. حاول مرة أخرى." : "Something went wrong. Please try again."
      );
    } finally {
      setRewardSubmitting(false);
    }
  }

  async function loadCompetition(type: "global" | "ramadan", forceRefresh = false) {
    if (competitionLoading) return;
    if (!forceRefresh && competitionLoaded && competitionType === type) return;

    setCompetitionType(type);
    setCompetitionLoading(true);
    setCompetitionError("");

    try {
      const result = await getCompetitionLeaderboard(type);

      if (!result.success) {
        setCompetitionError(
          result.message ||
            (ar
              ? "تعذّر تحميل لوحة المتصدرين. حاول مرة أخرى."
              : "Unable to load the leaderboard. Please try again.")
        );
        setCompetitionEntries([]);
        return;
      }

      const rows = (result.entries ?? result.entries ?? []) as CompetitionEntry[];
      setCompetitionEntries(rows);
      setCompetitionLoaded(true);
    } catch {
      setCompetitionError(
        ar
          ? "حدث خطأ أثناء تحميل المنافسات."
          : "Something went wrong while loading competitions."
      );
      setCompetitionEntries([]);
    } finally {
      setCompetitionLoading(false);
    }
  }

  function openTab(tabId: string) {
    setActiveTab(tabId);
    setNotice("");

    if (tabId === "ramadan") {
      loadDailyChallenge();
    }

    if (tabId === "rewards") {
      loadChildRewards();
    }

    if (tabId === "profile") {
      loadChildProfile();
    }
  }

  function handleComplete(task: Task) {
    if (task.completed || isPending) return;

    setNotice("");

    startTransition(async () => {
      const result = await completeChildTask(task.task_id);

      if (!result.success) {
        setNotice(
          ar
            ? "تعذّر إكمال المهمة. يرجى المحاولة مرة أخرى."
            : result.message
        );
        return;
      }

      setTasks((current) =>
        current.map((item) =>
          item.task_id === task.task_id
            ? { ...item, completed: true }
            : item
        )
      );

      setStars((current) => current + result.pointsAwarded);
      setCompletedToday(result.completedToday);

      // Refresh the streak after a successful task completion.
      await loadChildStreakStatus();

      // Keep the Rewards balance synchronized when a task earns stars.
      if (rewardsLoaded) {
        await loadChildRewards(true);
      }
      if (profileLoaded) {
        await loadChildProfile(true);
      }

      setNotice(
        ar
          ? `رائع! لقد حصلت على ${result.pointsAwarded} نجوم! ⭐`
          : `Amazing! You earned ${result.pointsAwarded} stars! ⭐`
      );
    });
  }

  function handleSubmitAnswer(optionId: string) {
    if (
      !currentQuestion ||
      challengeFeedback ||
      challengeSubmitting ||
      currentQuestion.alreadyAnswered
    ) {
      return;
    }

    setSelectedOption(optionId);
    setChallengeSubmitting(true);

    startTransition(async () => {
      try {
        const result = await submitDailyChallengeAnswer(
          currentQuestion.questionId,
          optionId
        );

        if (!result.success) {
          setSelectedOption(null);
          setChallengeError(
            result.message ||
              (ar
                ? "تعذّر إرسال إجابتك. حاول مرة أخرى."
                : "Unable to submit your answer. Please try again.")
          );
          return;
        }

        // Refresh the streak after every submitted answer,
        // including incorrect answers.
        await loadChildStreakStatus();

        const feedback: ChallengeFeedback = {
          isCorrect: Boolean(result.isCorrect),
          pointsAwarded: Number(result.pointsAwarded || 0),
          correctOption: result.correctOption || "",
          explanationEn: result.explanationEn || "",
          explanationAr: result.explanationAr || "",
        };

        setChallengeFeedback(feedback);

        setChallengeQuestions((current) =>
          current.map((question) =>
            question.questionId === currentQuestion.questionId
              ? { ...question, alreadyAnswered: true }
              : question
          )
        );

        if (feedback.pointsAwarded > 0) {
          setStars(Number(result.totalStars));

          // Keep the Rewards balance synchronized when a quiz earns stars.
          if (rewardsLoaded) {
            await loadChildRewards(true);
          }
          if (profileLoaded) {
            await loadChildProfile(true);
          }
        }
      } catch {
        setSelectedOption(null);
        setChallengeError(
          ar
            ? "حدث خطأ. يرجى المحاولة مرة أخرى."
            : "Something went wrong. Please try again."
        );
      } finally {
        setChallengeSubmitting(false);
      }
    });
  }

  function handleNextQuestion() {
    setChallengeFeedback(null);
    setSelectedOption(null);
    setChallengeError("");

    const nextUnanswered = challengeQuestions.findIndex(
      (question, index) =>
        index > currentQuestionIndex && !question.alreadyAnswered
    );

    if (nextUnanswered !== -1) {
      setCurrentQuestionIndex(nextUnanswered);
      return;
    }

    const earlierUnanswered = challengeQuestions.findIndex(
      (question) => !question.alreadyAnswered
    );

    if (earlierUnanswered !== -1) {
      setCurrentQuestionIndex(earlierUnanswered);
    }
  }

  // Every 500 lifetime stars advances the child by one level.
  const homeLevel = Math.floor(stars / 500) + 1;
  const homeLevelProgress = stars % 500;

  return (
    <main className="hero-app">
      <div className="hero-floating-stars" aria-hidden="true">
        {Array.from({ length: 12 }, (_, index) => (
          <span key={index} className={`hero-floating-star star-${index + 1}`}>
            {index % 3 === 0 ? "✦" : index % 3 === 1 ? "✧" : "★"}
          </span>
        ))}
      </div>
      <style jsx global>{`
        .hero-app { position: relative; isolation: isolate; }
        .hero-app-shell { position: relative; z-index: 1; }
        .hero-floating-stars {
          position: fixed; inset: 0; overflow: hidden; pointer-events: none;
          z-index: 0;
        }
        .hero-floating-star {
          position: absolute; bottom: -36px; display: block;
          color: #ffd75e; opacity: 0; font-size: 15px;
          text-shadow: 0 0 9px rgba(255, 215, 94, .48);
          animation: hero-star-float 13s linear infinite, hero-star-twinkle 2.8s ease-in-out infinite;
          will-change: transform, opacity;
        }
        .star-1 { left: 7%; animation-delay: -2s, -.5s; font-size: 13px; }
        .star-2 { left: 17%; animation-delay: -9s, -1.4s; font-size: 17px; }
        .star-3 { left: 27%; animation-delay: -5s, -.8s; font-size: 11px; }
        .star-4 { left: 38%; animation-delay: -11s, -2s; font-size: 16px; }
        .star-5 { left: 48%; animation-delay: -3s, -1s; font-size: 12px; }
        .star-6 { left: 58%; animation-delay: -8s, -.2s; font-size: 18px; }
        .star-7 { left: 68%; animation-delay: -6s, -1.7s; font-size: 12px; }
        .star-8 { left: 78%; animation-delay: -12s, -.9s; font-size: 15px; }
        .star-9 { left: 89%; animation-delay: -4s, -2.2s; font-size: 11px; }
        .star-10 { left: 95%; animation-delay: -10s, -.4s; font-size: 16px; }
        .star-11 { left: 33%; animation-delay: -7s, -1.1s; font-size: 10px; }
        .star-12 { left: 73%; animation-delay: -1s, -1.9s; font-size: 13px; }
        @keyframes hero-star-float {
          0% { transform: translate3d(0, 0, 0) rotate(0deg); opacity: 0; }
          12% { opacity: .34; }
          82% { opacity: .22; }
          100% { transform: translate3d(18px, -115vh, 0) rotate(110deg); opacity: 0; }
        }
        @keyframes hero-star-twinkle {
          0%, 100% { filter: brightness(.9); }
          50% { filter: brightness(1.35); }
        }
        @media (prefers-reduced-motion: reduce) {
          .hero-floating-stars { display: none; }
        }
      `}</style>
      <div className="hero-app-shell">
        <header className="hero-topbar">
          <Link href="/kids/home" className="hero-brand">
            <span>🌙</span>
            <span>
              RAMADAN <strong>HEROES</strong><i> ✦</i>
            </span>
          </Link>

          <form action={childLogout}>
            <button className="hero-exit" type="submit">
              {ar ? "خروج" : "Exit"}
            </button>
          </form>
        </header>

        {activeTab === "home" && (
          <>
            <section className="hero-home-welcome">
              <div className="hero-welcome-top">
                <HeroAvatar avatar={currentAvatar} size={76} />

                <div>
                  <p className="hero-eyebrow">
                    {ar ? "السلام عليكم،" : "ASSALAMU ALAIKUM,"}
                  </p>

                  <h1>{firstName}! 👋</h1>

                  <p className="hero-subtitle">
                    {ar
                      ? "هل أنت مستعد لمغامرتك القادمة؟"
                      : "Ready for your next adventure?"}
                  </p>
                </div>

                <span className="hero-bell">🔔</span>
              </div>

              <div className="hero-level-card">
                <div className="hero-level-icon">⭐</div>

                <div className="hero-level-info">
                  <strong>
                    {ar
                      ? `المستوى ${homeLevel} · البطل الصغير`
                      : `Level ${homeLevel} · Little Hero`}
                  </strong>

                  <span>
                    {stars.toLocaleString()}{" "}
                    {ar ? "نجمة حصلت عليها" : "stars earned"}
                  </span>

                  <div className="hero-progress-track">
                    <div
                      className="hero-progress-fill"
                      style={{
                        width: `${(homeLevelProgress / 500) * 100}%`,
                      }}
                    />
                  </div>
                </div>
              </div>
            </section>

            <section className="hero-stat-grid">
              <article className="hero-stat-card hero-stat-purple">
                <span>⭐</span>
                <strong>
                  {rewardsLoaded ? availableStars.toLocaleString() : "—"}
                </strong>
                <small>{ar ? "النجوم المتاحة" : "Available Stars"}</small>
              </article>

              <article className="hero-stat-card hero-stat-gold">
                <span>🔥</span>
                <strong>{streakLoaded ? dayStreak : "—"}</strong>
                <small>{ar ? "أيام متتالية" : "Day Streak"}</small>
              </article>

              <article className="hero-stat-card hero-stat-green">
                <span>🏆</span>
                <strong>0</strong>
                <small>{ar ? "شاراتي" : "My Badges"}</small>
              </article>
            </section>

            <section className="hero-today-card">
              <div className="hero-section-heading">
                <div>
                  <p className="hero-eyebrow">
                    {ar ? "مهمتك اليومية" : "YOUR DAILY MISSION"}
                  </p>

                  <h2>
                    {ar ? "تقدم اليوم" : "Today's Progress"}
                  </h2>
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
                  ? ar
                    ? "رائع! لقد أكملت جميع أنشطة اليوم! 🎉"
                    : "Amazing! You completed all today's activities! 🎉"
                  : ar
                    ? "واصل التقدم يا بطل صغير. كل عمل صالح له قيمة!"
                    : "Keep going, little hero. Every good deed counts!"}
              </p>

              <button
                className="hero-back-home"
                onClick={() => openTab("tasks")}
              >
                {ar ? "اكتشف مهام اليوم ←" : "Explore Today's Tasks →"}
              </button>
            </section>

            <section className="hero-journey-banner">
              <span>🌙</span>

              <div>
                <h2>
                  {ar
                    ? "مغامرتك الرمضانية في انتظارك!"
                    : "Your Ramadan adventure awaits!"}
                </h2>

                <p>
                  {ar
                    ? "كل عمل صالح هو خطوة في رحلتك. استمر في التألق يا بطل!"
                    : "Every good deed is a step on your journey. Keep shining, little hero!"}
                </p>
                <button
                  type="button"
                  className="hero-back-home"
                  onClick={() => {
                    setActiveTab("competition");
                    void loadCompetition("global", true);
                  }}
                >
                  {ar ? "🏆 اكتشف المنافسات" : "🏆 Explore Competitions"}
                </button>
              </div>
            </section>
          </>
        )}

        {activeTab === "tasks" && (
          <section className="hero-tasks-page">
            <div className="hero-tasks-heading">
              <p className="hero-eyebrow">
                {ar ? "مهمتك اليومية" : "YOUR DAILY MISSION"}
              </p>

              <h1>
                {ar ? "مهام اليوم ⭐" : "Today's Tasks ⭐"}
              </h1>

              <p>
                {ar
                  ? "أكمل الأنشطة واجمع النجوم!"
                  : "Complete activities and earn stars!"}
              </p>
            </div>

            <div className="hero-task-summary">
              <div>
                <strong>
                  {completedToday} / {totalTasks}
                </strong>
                <small>
                  {ar ? "المهام المكتملة اليوم" : "Tasks completed today"}
                </small>
              </div>

              <div>
                <strong>⭐ {stars}</strong>
                <small>
                  {ar ? "إجمالي النجوم" : "Total stars earned"}
                </small>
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
                  {category.icon}{" "}
                  {ar ? category.arLabel : category.label}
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
                <h2>
                  {group.icon} {ar ? group.arLabel : group.label}
                </h2>

                <div className="hero-task-list">
                  {group.tasks.map((task) => {
                    const translation = taskTranslations[task.task_key];

                    return (
                      <article
                        className={`hero-task-card ${
                          task.completed ? "completed" : ""
                        }`}
                        key={task.task_id}
                      >
                        <span className="hero-task-icon">
                          {task.icon}
                        </span>

                        <div className="hero-task-details">
                          <strong>
                            {ar
                              ? translation?.title || task.title
                              : task.title}
                          </strong>

                          <small>
                            {ar
                              ? translation?.description || task.description
                              : task.description}
                          </small>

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
                          {task.completed
                            ? ar
                              ? "✓ مكتملة"
                              : "✓ Done"
                            : isPending
                              ? "..."
                              : ar
                                ? "إكمال"
                                : "Complete"}
                        </button>
                      </article>
                    );
                  })}
                </div>
              </section>
            ))}

            {tasks.length === 0 && (
              <p className="hero-muted">
                {ar
                  ? "لا توجد أنشطة متاحة حالياً."
                  : "No activities are available right now."}
              </p>
            )}

            <p className="hero-demo-note">
              {ar
                ? "يمكنك الحصول على النجوم من كل نشاط مرة واحدة يومياً."
                : "Each activity can earn stars once per day."}
            </p>
          </section>
        )}

        {activeTab === "ramadan" && (
          <section className="hero-tasks-page">
            <div className="hero-tasks-heading">
              <p className="hero-eyebrow">
                {ar ? "تحدي الأبطال اليومي" : "THE DAILY HERO CHALLENGE"}
              </p>

              <h1>
                {ar ? "🌙 التحدي الإسلامي اليومي" : "🌙 Islamic Daily Challenge"}
              </h1>

              <p>
                {ar
                  ? "اختبر معلوماتك الإسلامية واجمع النجوم!"
                  : "Test your Islamic knowledge and earn stars!"}
              </p>
            </div>

            {challengeDay !== null && (
              <div className="hero-task-summary">
                <div>
                  <strong>
                    {ar ? `اليوم ${challengeDay}` : `Day ${challengeDay}`}
                  </strong>
                  <small>
                    {ar ? "من رحلة رمضان" : "of your Ramadan journey"}
                  </small>
                </div>

                <div>
                  <strong>
                    {answeredQuestions} / {challengeQuestions.length}
                  </strong>
                  <small>
                    {ar ? "أسئلة تمت الإجابة عنها" : "Questions answered"}
                  </small>
                </div>
              </div>
            )}

            {challengeError && (
              <div className="hero-task-notice" role="alert">
                {challengeError}
                <button
                  type="button"
                  className="hero-back-home"
                  onClick={() => {
                    setChallengeLoaded(false);
                    setChallengeError("");
                    loadDailyChallenge();
                  }}
                >
                  {ar ? "حاول مرة أخرى" : "Try again"}
                </button>
              </div>
            )}

            {!challengeLoaded && !challengeError && (
              <div className="hero-coming-card">
                <div className="hero-coming-icon">🌙</div>
                <h2>
                  {ar ? "استعد للتحدي!" : "Get ready for the challenge!"}
                </h2>
                <p>
                  {ar
                    ? "خمسة أسئلة جديدة في انتظارك. كل إجابة صحيحة تساوي 10 نجوم!"
                    : "Five questions are waiting for you. Every correct answer earns 10 stars!"}
                </p>
                <button
                  type="button"
                  className="hero-back-home"
                  disabled={isPending}
                  onClick={loadDailyChallenge}
                >
                  {isPending
                    ? "..."
                    : ar
                      ? "ابدأ التحدي"
                      : "Start Challenge"}
                </button>
              </div>
            )}

            {challengeLoaded && challengeQuestions.length === 0 && (
              <div className="hero-coming-card">
                <div className="hero-coming-icon">🌟</div>
                <h2>
                  {ar ? "لا توجد أسئلة متاحة" : "No questions available"}
                </h2>
                <p>
                  {ar
                    ? "لا توجد أسئلة لهذا اليوم حتى الآن. عد لاحقاً!"
                    : "There are no questions available for this day yet. Come back later!"}
                </p>
              </div>
            )}

            {challengeLoaded && allQuestionsAnswered && (
              <div className="hero-coming-card">
                <div className="hero-coming-icon">🏆</div>
                <h2>
                  {ar ? "أحسنت يا بطل!" : "Amazing work, Hero!"}
                </h2>
                <p>
                  {ar
                    ? "لقد أجبت عن جميع أسئلة تحدي اليوم. عد غداً لتحدٍ جديد!"
                    : "You have answered all today's challenge questions. Come back tomorrow for a new challenge!"}
                </p>
                <div className="hero-task-summary">
                  <div>
                    <strong>⭐ {answeredQuestions}</strong>
                    <small>
                      {ar ? "أسئلة مكتملة" : "Questions completed"}
                    </small>
                  </div>
                  <div>
                    <strong>{challengeQuestions.length * 10}</strong>
                    <small>
                      {ar ? "أقصى نجوم ممكنة" : "Maximum possible stars"}
                    </small>
                  </div>
                </div>
              </div>
            )}

            {challengeLoaded &&
              currentQuestion &&
              !allQuestionsAnswered && (
                <div className="hero-today-card">
                  <div className="hero-section-heading">
                    <div>
                      <p className="hero-eyebrow">
                        {ar ? "السؤال" : "QUESTION"}
                      </p>
                      <h2>
                        {ar
                          ? `السؤال ${currentQuestionIndex + 1} من ${challengeQuestions.length}`
                          : `Question ${currentQuestionIndex + 1} of ${challengeQuestions.length}`}
                      </h2>
                    </div>
                    <span className="hero-progress-count">⭐ +10</span>
                  </div>

                  <div className="hero-progress-track hero-today-track">
                    <div
                      className="hero-progress-fill"
                      style={{
                        width: `${
                          (answeredQuestions / challengeQuestions.length) *
                          100
                        }%`,
                      }}
                    />
                  </div>

                  <h2
                    style={{
                      marginTop: "24px",
                      marginBottom: "20px",
                      lineHeight: 1.6,
                      textAlign: ar ? "right" : "left",
                    }}
                    dir={ar ? "rtl" : "ltr"}
                  >
                    {ar
                      ? currentQuestion.questionAr
                      : currentQuestion.questionEn}
                  </h2>

                  <div
                    style={{
                      display: "grid",
                      gap: "12px",
                    }}
                  >
                    {currentQuestion.options.map((option) => {
                      const isSelected = selectedOption === option.id;
                      const isCorrectAnswer =
                        challengeFeedback?.correctOption === option.id;

                      let background = "rgba(255,255,255,0.75)";
                      let border = "1px solid rgba(120,100,160,0.2)";

                      if (challengeFeedback && isCorrectAnswer) {
                        background = "rgba(34,197,94,0.15)";
                        border = "2px solid #22c55e";
                      } else if (
                        challengeFeedback &&
                        isSelected &&
                        !challengeFeedback.isCorrect
                      ) {
                        background = "rgba(239,68,68,0.12)";
                        border = "2px solid #ef4444";
                      } else if (isSelected && !challengeFeedback) {
                        background = "rgba(139,92,246,0.12)";
                        border = "2px solid #8b5cf6";
                      }

                      return (
                        <button
                          key={option.id}
                          type="button"
                          disabled={
                            Boolean(challengeFeedback) ||
                            challengeSubmitting ||
                            currentQuestion.alreadyAnswered
                          }
                          onClick={() => handleSubmitAnswer(option.id)}
                          style={{
                            display: "flex",
                            alignItems: "center",
                            gap: "12px",
                            width: "100%",
                            padding: "16px",
                            borderRadius: "16px",
                            border,
                            background,
                            cursor:
                              challengeFeedback || challengeSubmitting
                                ? "default"
                                : "pointer",
                            textAlign: ar ? "right" : "left",
                            color: "inherit",
                            font: "inherit",
                            opacity: challengeSubmitting && isSelected ? 0.7 : 1,
                          }}
                          dir={ar ? "rtl" : "ltr"}
                        >
                          <span
                            style={{
                              display: "inline-flex",
                              alignItems: "center",
                              justifyContent: "center",
                              minWidth: "32px",
                              height: "32px",
                              borderRadius: "50%",
                              background: "rgba(139,92,246,0.12)",
                              fontWeight: 700,
                            }}
                          >
                            {option.id.toUpperCase()}
                          </span>

                          <span style={{ flex: 1 }}>
                            {ar ? option.ar : option.en}
                          </span>

                          {challengeFeedback && isCorrectAnswer && (
                            <span>✅</span>
                          )}

                          {challengeFeedback &&
                            isSelected &&
                            !challengeFeedback.isCorrect && <span>❌</span>}
                        </button>
                      );
                    })}
                  </div>

                  {challengeSubmitting && (
                    <p className="hero-muted" role="status">
                      {ar ? "جارٍ التحقق من إجابتك..." : "Checking your answer..."}
                    </p>
                  )}

                  {challengeFeedback && (
                    <div
                      className="hero-task-notice"
                      role="status"
                      style={{
                        marginTop: "20px",
                        padding: "18px",
                      }}
                    >
                      <h3>
                        {challengeFeedback.isCorrect
                          ? ar
                            ? "🎉 إجابة صحيحة! أحسنت!"
                            : "🎉 Correct answer! Well done!"
                          : ar
                            ? "لا بأس! حاول في السؤال القادم."
                            : "That's okay! Try the next question."}
                      </h3>

                      {challengeFeedback.isCorrect && (
                        <p>
                          +{challengeFeedback.pointsAwarded} ⭐
                        </p>
                      )}

                      <p style={{ lineHeight: 1.7 }}>
                        {ar
                          ? challengeFeedback.explanationAr
                          : challengeFeedback.explanationEn}
                      </p>

                      <button
                        type="button"
                        className="hero-back-home"
                        onClick={handleNextQuestion}
                      >
                        {ar ? "السؤال التالي ←" : "Next Question →"}
                      </button>
                    </div>
                  )}

                  {!challengeFeedback && currentQuestion.alreadyAnswered && (
                    <p className="hero-muted">
                      {ar
                        ? "لقد أجبت عن هذا السؤال من قبل."
                        : "You have already answered this question."}
                    </p>
                  )}
                </div>
              )}

            <p className="hero-demo-note">
              {ar
                ? "كل إجابة صحيحة تمنحك 10 نجوم. يمكنك الإجابة عن كل سؤال مرة واحدة فقط."
                : "Each correct answer earns 10 stars. You can answer each question only once."}
            </p>
          </section>
        )}

        {activeTab === "rewards" && (
          <section className="hero-tasks-page">
            <div className="hero-tasks-heading">
              <p className="hero-eyebrow">
                {ar ? "مكافآت الأبطال" : "HERO REWARDS"}
              </p>
              <h1>{ar ? "مكافآتي 🎁" : "My Rewards 🎁"}</h1>
              <p>
                {ar
                  ? "اجمع النجوم واختر المكافأة التي تحبها!"
                  : "Collect stars and choose the rewards you love!"}
              </p>
            </div>

            <div className="hero-task-summary">
              <div>
                <strong>⭐ {availableStars.toLocaleString()}</strong>
                <small>{ar ? "النجوم المتاحة" : "Available stars"}</small>
              </div>
              <div>
                <strong>
                  {rewards.reduce((sum, item) => sum + item.pendingCount, 0)}
                </strong>
                <small>{ar ? "طلبات قيد الانتظار" : "Pending requests"}</small>
              </div>
            </div>

            {rewardsError && (
              <div className="hero-task-notice" role="status">
                {rewardsError}
              </div>
            )}

            {rewardsLoading && (
              <div className="hero-coming-card">
                <div className="hero-coming-icon">🎁</div>
                <p>{ar ? "جارٍ تحميل المكافآت..." : "Loading your rewards..."}</p>
              </div>
            )}

            {!rewardsLoading && rewards.length === 0 && rewardsLoaded && (
              <div className="hero-coming-card">
                <div className="hero-coming-icon">🌟</div>
                <h2>{ar ? "لا توجد مكافآت متاحة الآن" : "No rewards available yet"}</h2>
                <p>
                  {ar
                    ? "عد لاحقاً لاكتشاف المكافآت الجديدة!"
                    : "Come back later to discover new rewards!"}
                </p>
              </div>
            )}

            {!rewardsLoading && rewards.map((reward) => (
              <article className="hero-task-card" key={reward.rewardId}>
                <span className="hero-task-icon">{reward.icon}</span>

                <div className="hero-task-details">
                  <strong>{ar ? reward.nameAr : reward.nameEn}</strong>
                  <small>
                    {ar ? reward.descriptionAr : reward.descriptionEn}
                  </small>
                  <b>{reward.starsRequired.toLocaleString()} ⭐</b>
                  {reward.pendingCount > 0 && (
                    <small>
                      {ar
                        ? `${reward.pendingCount} طلب قيد الانتظار`
                        : `${reward.pendingCount} pending request(s)`}
                    </small>
                  )}
                </div>

                <button
                  type="button"
                  className="hero-task-button"
                  disabled={!reward.canRedeem || rewardSubmitting}
                  onClick={() => handleRequestReward(reward)}
                >
                  {rewardSubmitting
                    ? "..."
                    : reward.canRedeem
                      ? ar ? "اطلب المكافأة" : "Redeem"
                      : ar ? "نجوم غير كافية" : "Not enough stars"}
                </button>
              </article>
            ))}

            <p className="hero-demo-note">
              {ar
                ? "سيتم حجز النجوم عند إرسال الطلب. يراجع والداك الطلب، وتُخصم النجوم عند الموافقة فقط."
                : "Stars are reserved when you submit a request. Your parents review it, and stars are spent only when they approve."}
            </p>

            <button
              type="button"
              className="hero-back-home"
              onClick={() => setActiveTab("home")}
            >
              {ar ? "→ العودة للرئيسية" : "← Back to Home"}
            </button>
          </section>
        )}

        {activeTab === "profile" && (
          <section className="hero-tasks-page" dir={ar ? "rtl" : "ltr"}>
            <div className="hero-tasks-heading">
              <p className="hero-eyebrow">
                {ar ? "مغامرتك الرمضانية" : "YOUR RAMADAN ADVENTURE"}
              </p>
              <h1>{ar ? "ملف بطلي 🦸" : "My Hero Profile 🦸"}</h1>
              <p>
                {ar
                  ? "اكتشف إنجازاتك واستمر في التألق!"
                  : "Celebrate your achievements and keep shining!"}
              </p>
            </div>

            {profileError && (
              <div className="hero-task-notice" role="alert">
                {profileError}
                <button
                  type="button"
                  className="hero-back-home"
                  onClick={() => loadChildProfile(true)}
                  disabled={profileLoading}
                >
                  {ar ? "حاول مرة أخرى" : "Try again"}
                </button>
              </div>
            )}

            {profileNotice && (
              <div className="hero-task-notice" role="status">
                {profileNotice}
              </div>
            )}

            {profileLoading && !profile && (
              <div className="hero-coming-card">
                <div className="hero-coming-icon">🌙</div>
                <p>{ar ? "جارٍ تحميل ملفك الشخصي..." : "Loading your hero profile..."}</p>
              </div>
            )}

            {profile && (
              <>
                <section
                  className="hero-home-welcome"
                  style={{ textAlign: "center", padding: "24px 18px" }}
                >
                  <div style={{ display: "flex", justifyContent: "center", marginBottom: 12 }}>
                    <HeroAvatar avatar={currentAvatar} size={112} />
                  </div>
                  <p className="hero-eyebrow">
                    {ar ? "بطل رمضان" : "RAMADAN HERO"}
                  </p>
                  <h2 style={{ margin: "6px 0", fontSize: "1.7rem" }}>
                    {profile.displayName} 🌟
                  </h2>
                  <p className="hero-muted">
                    {ar ? "واصل رحلتك واجمع الإنجازات!" : "Keep going and collect amazing achievements!"}
                  </p>
                  <div style={{ maxWidth: 360, margin: "18px auto 4px", textAlign: ar ? "right" : "left" }}>
                    <div style={{ display: "flex", justifyContent: "space-between", gap: 12, marginBottom: 8, fontWeight: 800 }}>
                      <span>
                        {ar
                          ? `المستوى ${Math.floor(profile.totalEarned / 500) + 1}`
                          : `Level ${Math.floor(profile.totalEarned / 500) + 1}`}
                      </span>
                      <span>{profile.totalEarned % 500} / 500 ⭐</span>
                    </div>
                    <div className="hero-progress-track">
                      <div
                        className="hero-progress-fill"
                        style={{
                          width: `${(profile.totalEarned % 500) / 5}%`,
                        }}
                      />
                    </div>
                  </div>
                  <button
                    type="button"
                    className="hero-back-home"
                    onClick={() => {
                      setSelectedAvatar(currentAvatar);
                      setAvatarPickerOpen((open) => !open);
                    }}
                  >
                    {avatarPickerOpen
                      ? ar ? "إغلاق اختيار الصورة" : "Close avatar picker"
                      : ar ? "🎨 غيّر بطلك" : "🎨 Change my avatar"}
                  </button>
                </section>

                {avatarPickerOpen && (
                  <section className="hero-today-card">
                    <h2>{ar ? "اختر بطلك المفضل" : "Choose your hero"}</h2>
                    <p className="hero-muted">
                      {ar ? "اختر الشخصية التي تمثلك." : "Pick the character that represents you."}
                    </p>
                    <div
                      style={{
                        display: "grid",
                        gridTemplateColumns: "repeat(4, minmax(0, 1fr))",
                        gap: 10,
                        marginTop: 16,
                      }}
                    >
                      {Array.from({ length: 10 }, (_, index) => {
                        const avatarId = `hero-${String(index + 1).padStart(2, "0")}`;
                        const selected = selectedAvatar === avatarId;
                        return (
                          <button
                            key={avatarId}
                            type="button"
                            aria-label={`${ar ? "اختر الشخصية" : "Select character"} ${index + 1}`}
                            aria-pressed={selected}
                            onClick={() => setSelectedAvatar(avatarId)}
                            style={{
                              position: "relative",
                              aspectRatio: "1 / 1",
                              padding: 4,
                              borderRadius: 18,
                              border: selected ? "3px solid #8b45d6" : "2px solid #eadcf7",
                              background: "#fff7fd",
                              boxShadow: selected ? "0 0 0 3px #8b45d622" : "none",
                              cursor: "pointer",
                            }}
                          >
                            <HeroAvatar avatar={avatarId} size={68} />
                            {selected && (
                              <span
                                style={{
                                  position: "absolute",
                                  top: 3,
                                  right: 3,
                                  width: 23,
                                  height: 23,
                                  borderRadius: "50%",
                                  display: "grid",
                                  placeItems: "center",
                                  color: "white",
                                  background: "#7c3fc2",
                                  border: "2px solid white",
                                  fontWeight: 800,
                                }}
                              >
                                ✓
                              </span>
                            )}
                          </button>
                        );
                      })}
                    </div>
                    <div style={{ display: "flex", gap: 10, flexWrap: "wrap", marginTop: 18 }}>
                      <button
                        type="button"
                        className="hero-task-button"
                        disabled={avatarSubmitting || selectedAvatar === currentAvatar}
                        onClick={handleSaveAvatar}
                      >
                        {avatarSubmitting
                          ? "..."
                          : ar ? "حفظ الصورة" : "Save avatar"}
                      </button>
                      <button
                        type="button"
                        className="hero-back-home"
                        disabled={avatarSubmitting}
                        onClick={() => {
                          setSelectedAvatar(currentAvatar);
                          setAvatarPickerOpen(false);
                        }}
                      >
                        {ar ? "إلغاء" : "Cancel"}
                      </button>
                    </div>
                  </section>
                )}

                <div className="hero-stat-grid">
                  <article className="hero-stat-card hero-stat-gold">
                    <span>⭐</span>
                    <strong>{profile.totalEarned.toLocaleString()}</strong>
                    <small>{ar ? "إجمالي النجوم المكتسبة" : "Lifetime Stars Earned"}</small>
                  </article>
                  <article className="hero-stat-card hero-stat-purple">
                    <span>💎</span>
                    <strong>{availableStars.toLocaleString()}</strong>
                    <small>{ar ? "النجوم المتاحة" : "Available Stars"}</small>
                  </article>
                  <article className="hero-stat-card hero-stat-green">
                    <span>🎯</span>
                    <strong>{profile.tasksCompleted.toLocaleString()}</strong>
                    <small>{ar ? "مهام مكتملة" : "Tasks Completed"}</small>
                  </article>
                  <article className="hero-stat-card hero-stat-purple">
                    <span>📅</span>
                    <strong>{profile.activeDays.toLocaleString()}</strong>
                    <small>{ar ? "أيام النشاط" : "Active Days"}</small>
                  </article>
                </div>

                <section className="hero-today-card">
                  <div className="hero-section-heading">
                    <div>
                      <p className="hero-eyebrow">{ar ? "إنجازاتك" : "YOUR ACHIEVEMENTS"}</p>
                      <h2>{ar ? "رحلة التعلم والعمل" : "Learning & Good Deeds"}</h2>
                    </div>
                    <span className="hero-progress-count">🏆</span>
                  </div>
                  <div className="hero-task-summary">
                    <div>
                      <strong>{profile.quizQuestionsAnswered.toLocaleString()}</strong>
                      <small>{ar ? "أسئلة تمت الإجابة عنها" : "Quiz Questions Answered"}</small>
                    </div>
                    <div>
                      <strong>{profile.correctAnswers.toLocaleString()}</strong>
                      <small>{ar ? "إجابات صحيحة" : "Correct Answers"}</small>
                    </div>
                  </div>
                  <div className="hero-task-summary">
                    <div>
                      <strong>
                        {profile.quizQuestionsAnswered > 0
                          ? `${Math.round((profile.correctAnswers / profile.quizQuestionsAnswered) * 100)}%`
                          : "—"}
                      </strong>
                      <small>{ar ? "دقة الإجابات" : "Quiz Accuracy"}</small>
                    </div>
                    <div>
                      <strong>{profile.totalActivities.toLocaleString()}</strong>
                      <small>{ar ? "إجمالي الأنشطة" : "Total Activities"}</small>
                    </div>
                  </div>
                  <p className="hero-demo-note">
                    {ar
                      ? `نجوم المهام: ${profile.taskStars.toLocaleString()} ⭐ · نجوم التحدي: ${profile.quizStars.toLocaleString()} ⭐`
                      : `Task stars: ${profile.taskStars.toLocaleString()} ⭐ · Challenge stars: ${profile.quizStars.toLocaleString()} ⭐`}
                  </p>
                </section>

                <section className="hero-journey-banner">
                  <span>🌙</span>
                  <div>
                    <h2>{ar ? "رحلتك مع رمضان" : "Your Ramadan Journey"}</h2>
                    <p>
                      {ar ? "بدأت رحلتك في" : "Your journey started on"}{" "}
                      {new Date(profile.createdAt).toLocaleDateString(
                        ar ? "ar-EG" : "en-GB",
                        { day: "numeric", month: "long", year: "numeric" }
                      )}
                    </p>
                  </div>
                </section>
              </>
            )}

            <button
              type="button"
              className="hero-back-home"
              onClick={() => setActiveTab("home")}
            >
              {ar ? "→ العودة للرئيسية" : "← Back to Home"}
            </button>
          </section>
        )}

        {activeTab === "competition" && (
          <section className="hero-tasks-page" dir={ar ? "rtl" : "ltr"}>
            <div className="hero-tasks-heading">
              <p className="hero-eyebrow">
                {ar ? "تحدَّ أبطال رمضان" : "CHALLENGE THE HEROES"}
              </p>
              <h1>{ar ? "🏆 المنافسات" : "🏆 Competitions"}</h1>
              <p>
                {ar
                  ? "اجمع النجوم وكن من أبطال لوحة المتصدرين!"
                  : "Earn stars and climb the leaderboard!"}
              </p>
            </div>

            <div
              style={{
                display: "grid",
                gridTemplateColumns: "repeat(2, minmax(0, 1fr))",
                gap: 10,
                marginBottom: 18,
              }}
            >
              <button
                type="button"
                className="hero-back-home"
                aria-pressed={competitionType === "global"}
                disabled={competitionLoading}
                onClick={() => void loadCompetition("global", true)}
                style={{
                  opacity: competitionType === "global" ? 1 : 0.68,
                  outline: competitionType === "global" ? "3px solid #8b45d6" : "none",
                }}
              >
                {ar ? "🌍 المتصدرون" : "🌍 Global"}
              </button>
              <button
                type="button"
                className="hero-back-home"
                aria-pressed={competitionType === "ramadan"}
                disabled={competitionLoading}
                onClick={() => void loadCompetition("ramadan", true)}
                style={{
                  opacity: competitionType === "ramadan" ? 1 : 0.68,
                  outline: competitionType === "ramadan" ? "3px solid #8b45d6" : "none",
                }}
              >
                {ar ? "🌙 بطولة رمضان" : "🌙 Ramadan Tournament"}
              </button>
            </div>

            {competitionLoading && (
              <div className="hero-coming-card" role="status">
                <div className="hero-coming-icon">🏆</div>
                <p>{ar ? "جارٍ تحميل لوحة المتصدرين..." : "Loading leaderboard..."}</p>
              </div>
            )}

            {competitionError && (
              <div className="hero-task-notice" role="alert">
                {competitionError}
                <button
                  type="button"
                  className="hero-back-home"
                  onClick={() => void loadCompetition(competitionType, true)}
                  disabled={competitionLoading}
                >
                  {ar ? "حاول مرة أخرى" : "Try again"}
                </button>
              </div>
            )}

            {!competitionLoading && !competitionError && competitionLoaded && competitionEntries.length === 0 && (
              <div className="hero-coming-card">
                <div className="hero-coming-icon">🌟</div>
                <h2>{ar ? "لا توجد نتائج بعد" : "No rankings yet"}</h2>
                <p>
                  {ar
                    ? "ابدأ بجمع النجوم لتظهر في لوحة المتصدرين!"
                    : "Start earning stars to appear on the leaderboard!"}
                </p>
              </div>
            )}

            {!competitionLoading && competitionEntries.map((entry) => (
              <article
                className="hero-task-card"
                key={`${competitionType}-${entry.rank}-${entry.nickname}`}
                style={{ alignItems: "center" }}
              >
                <span
                  className="hero-task-icon"
                  aria-label={ar ? `المركز ${entry.rank}` : `Rank ${entry.rank}`}
                >
                  {entry.rank === 1 ? "🥇" : entry.rank === 2 ? "🥈" : entry.rank === 3 ? "🥉" : `#${entry.rank}`}
                </span>
                <div className="hero-task-details">
                  <strong>{entry.nickname}</strong>
                  <small>{ar ? `المركز ${entry.rank}` : `Rank ${entry.rank}`}</small>
                  <b>{Number(entry.stars || 0).toLocaleString()} ⭐</b>
                </div>
                <span style={{ fontSize: 28 }} aria-hidden="true">
                  {entry.avatar || "🦸"}
                </span>
              </article>
            ))}

            <p className="hero-demo-note">
              {competitionType === "ramadan"
                ? ar
                  ? "بطولة رمضان من ٨ فبراير إلى ٨ مارس ٢٠٢٧. يتم ترتيب الأبطال حسب النجوم المكتسبة خلال البطولة."
                  : "Ramadan Tournament runs from 8 February to 8 March 2027. Rankings are based on stars earned during the tournament."
                : ar
                  ? "يتم ترتيب الأبطال حسب إجمالي النجوم المكتسبة طوال رحلتهم."
                  : "Heroes are ranked by their lifetime stars. Reward spending does not change rankings."}
            </p>

            <button
              type="button"
              className="hero-back-home"
              onClick={() => setActiveTab("home")}
            >
              {ar ? "→ العودة للرئيسية" : "← Back to Home"}
            </button>
          </section>
        )}

        <nav
          className="hero-bottom-nav"
          aria-label={ar ? "قائمة تنقل الأطفال" : "Child navigation"}
        >
          {tabs.map((tab) => (
            <button
              key={tab.id}
              type="button"
              onClick={() => openTab(tab.id)}
              className={`hero-nav-item ${
                activeTab === tab.id ? "active" : ""
              }`}
            >
              <span>{tab.icon}</span>
              <small>{ar ? tab.arLabel : tab.label}</small>
            </button>
          ))}
        </nav>
      </div>
    </main>
  );
}
