
"use server";

import { createAdminClient } from "@/lib/supabase/admin";
import { RAMADAN_CONFIG } from "@/lib/ramadan-config";
import { createClient } from "@/lib/supabase/server";
import { cookies } from "next/headers";
import { redirect } from "next/navigation";
import { revalidatePath } from "next/cache";

const COOKIE_NAME = "ramadan_child_session";

function getActiveChallengeDay(): number | null {
  if (RAMADAN_CONFIG.testingMode) {
    const day = RAMADAN_CONFIG.testDay;

    return Number.isInteger(day) && day >= 1 && day <= 30
      ? day
      : null;
  }

  const startDate = RAMADAN_CONFIG.startDate;

  if (!startDate || !/^\d{4}-\d{2}-\d{2}$/.test(startDate)) {
    return null;
  }

  const start = new Date(`${startDate}T00:00:00.000Z`);

  if (
    Number.isNaN(start.getTime()) ||
    start.toISOString().slice(0, 10) !== startDate
  ) {
    return null;
  }

  const parts = new Intl.DateTimeFormat("en-GB", {
    timeZone: "Africa/Cairo",
    year: "numeric",
    month: "2-digit",
    day: "2-digit",
  }).formatToParts(new Date());

  const getPart = (type: string) =>
    parts.find((part) => part.type === type)?.value || "";

  const today = new Date(
    `${getPart("year")}-${getPart("month")}-${getPart("day")}T00:00:00.000Z`
  );

  const elapsedDays = Math.floor(
    (today.getTime() - start.getTime()) / 86400000
  );

  const challengeDay = elapsedDays + 1;

  return challengeDay >= 1 && challengeDay <= 30
    ? challengeDay
    : null;
}

const value = (x: FormDataEntryValue | null) =>
  typeof x === "string" ? x.trim() : "";

// =============================================
// Independent child login: username + PIN
// =============================================

export async function loginChild(fd: FormData) {
  const username = value(fd.get("username")).toLowerCase();
  const pin = value(fd.get("pin"));

  if (!/^[a-z0-9_]{3,20}$/.test(username)) {
    redirect(
      "/kids?error=" +
        encodeURIComponent("Please enter a valid username.")
    );
  }

  if (!/^[0-9]{6}$/.test(pin)) {
    redirect(
      "/kids?error=" +
        encodeURIComponent("Please enter your 6-digit PIN.")
    );
  }

  const supabase = await createClient();

  const { data: token, error } = await supabase.rpc(
    "verify_child_login",
    {
      p_username: username,
      p_pin: pin,
    }
  );

  if (error) {
    console.error("Child login error:", error.message);
  }

  if (error || typeof token !== "string" || !token) {
    redirect(
      "/kids?error=" +
        encodeURIComponent(
          "Username or PIN is incorrect, or login is temporarily unavailable. Please try again."
        )
    );
  }

  const jar = await cookies();

  jar.set(COOKIE_NAME, token, {
    httpOnly: true,
    secure: process.env.NODE_ENV === "production",
    sameSite: "strict",
    path: "/",
    maxAge: 60 * 60 * 12,
  });

  redirect("/kids/home");
}

// =============================================
// Legacy parent-assisted PIN login
// Kept to avoid breaking any existing references
// =============================================

export async function verifyChildPin(fd: FormData) {
  const childId = value(fd.get("childId"));
  const pin = value(fd.get("pin"));

  if (!childId || !/^[0-9]{6}$/.test(pin)) {
    redirect(
      `/kids/pin?childId=${encodeURIComponent(
        childId
      )}&error=Enter%20a%20valid%206-digit%20PIN`
    );
  }

  const supabase = await createClient();

  const {
    data: { user },
  } = await supabase.auth.getUser();

  if (!user) redirect("/login");

  const { data: token, error } = await supabase.rpc(
    "verify_child_pin",
    {
      p_child_id: childId,
      p_pin: pin,
    }
  );

  if (error || !token) {
    redirect(
      `/kids/pin?childId=${encodeURIComponent(
        childId
      )}&error=${encodeURIComponent(
        "That PIN is not correct. Please try again."
      )}`
    );
  }

  await supabase.auth.signOut();

  const jar = await cookies();

  jar.set(COOKIE_NAME, token, {
    httpOnly: true,
    secure: process.env.NODE_ENV === "production",
    sameSite: "strict",
    path: "/",
    maxAge: 60 * 60 * 12,
  });

  redirect("/kids/home");
}

// =============================================
// Child logout
// =============================================

export async function childLogout() {
  const jar = await cookies();
  const token = jar.get(COOKIE_NAME)?.value;

  if (token) {
    const supabase = await createClient();

    await supabase.rpc("end_child_session", {
      p_token: token,
    });
  }

  jar.delete(COOKIE_NAME);
  redirect("/kids");
}

// =============================================
// Complete a task for the signed-in child
// =============================================

type TaskCompletionResult = {
  success: boolean;
  message: string;
  pointsAwarded: number;
  totalStars: number;
  completedToday: number;
  totalToday: number;
};

export async function completeChildTask(
  taskId: string
): Promise<TaskCompletionResult> {
  const failed: TaskCompletionResult = {
    success: false,
    message: "Something went wrong. Please try again.",
    pointsAwarded: 0,
    totalStars: 0,
    completedToday: 0,
    totalToday: 0,
  };

  const uuidPattern =
    /^[0-9a-f]{8}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{12}$/i;

  if (!uuidPattern.test(taskId)) {
    return {
      ...failed,
      message: "Invalid task.",
    };
  }

  const jar = await cookies();
  const token = jar.get(COOKIE_NAME)?.value;

  if (!token) {
    return {
      ...failed,
      message: "Your session has expired. Please sign in again.",
    };
  }

  const supabase = await createClient();

  const { data, error } = await supabase.rpc("complete_child_task", {
    p_token: token,
    p_task_id: taskId,
  });

  if (error) {
    console.error("Task completion error:", error.message);

    return {
      ...failed,
      message: "Unable to complete this task. Please try again.",
    };
  }

  const result = Array.isArray(data) ? data[0] : data;

  if (!result) {
    return {
      ...failed,
      message: "No task result was returned. Please try again.",
    };
  }

  revalidatePath("/kids/home");

  return {
    success: Boolean(result.success),
    message: result.message || "Task updated.",
    pointsAwarded: Number(result.points_awarded || 0),
    totalStars: Number(result.total_stars || 0),
    completedToday: Number(result.completed_today || 0),
    totalToday: Number(result.total_today || 0),
  };
}

export async function getDailyChallenge() {
  const cookieStore = await cookies();
  const token = cookieStore.get(COOKIE_NAME)?.value;

  if (!token) {
    return {
      success: false,
      message: "Please log in again.",
      challengeDay: null,
      questions: [],
    };
  }

  const challengeDay = getActiveChallengeDay();

  if (!challengeDay) {
    return {
      success: false,
      message: "There is no active challenge today.",
      challengeDay: null,
      questions: [],
    };
  }

  const admin = createAdminClient();

  const { data, error } = await admin.rpc("get_child_daily_challenge", {
    p_token: token,
    p_challenge_day: challengeDay,
  });

  if (error) {
    console.error("Daily challenge error:", error.message);

    return {
      success: false,
      message: "Unable to load today's challenge.",
      challengeDay,
      questions: [],
    };
  }

  const questions = (data ?? []).map((q: any) => ({
    questionId: q.question_id,
    category: q.category,
    questionEn: q.question_en,
    questionAr: q.question_ar,
    options: [
      { id: "a", en: q.option_a_en, ar: q.option_a_ar },
      { id: "b", en: q.option_b_en, ar: q.option_b_ar },
      { id: "c", en: q.option_c_en, ar: q.option_c_ar },
      { id: "d", en: q.option_d_en, ar: q.option_d_ar },
    ],
    alreadyAnswered: q.already_answered,
  }));

  return {
    success: true,
    message: "",
    challengeDay,
    questions,
  };
}

export async function submitDailyChallengeAnswer(
  questionId: string,
  selectedOption: string
) {
  const validOptions = ["a", "b", "c", "d"];

  if (
    !/^[0-9a-f]{8}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{12}$/i.test(
      questionId
    ) ||
    !validOptions.includes(selectedOption)
  ) {
    return {
      success: false,
      message: "Invalid answer.",
    };
  }

  const cookieStore = await cookies();
  const token = cookieStore.get(COOKIE_NAME)?.value;

  if (!token) {
    return {
      success: false,
      message: "Please log in again.",
    };
  }

  const challengeDay = getActiveChallengeDay();

  if (!challengeDay) {
    return {
      success: false,
      message: "There is no active challenge today.",
    };
  }

  const admin = createAdminClient();

  const { data, error } = await admin.rpc(
    "submit_child_daily_challenge_answer",
    {
      p_token: token,
      p_question_id: questionId,
      p_selected_option: selectedOption,
      p_challenge_day: challengeDay,
    }
  );

  if (error) {
    console.error("Submit challenge answer error:", error.message);

    return {
      success: false,
      message: "Unable to submit your answer.",
    };
  }

  const result = Array.isArray(data) ? data[0] : data;

  if (!result) {
    return {
      success: false,
      message: "No response received.",
    };
  }

  revalidatePath("/kids/home");

  return {
    success: result.success,
    isCorrect: result.is_correct,
    pointsAwarded: result.points_awarded,
    totalStars: result.total_stars,
    correctOption: result.correct_option,
    explanationEn: result.explanation_en,
    explanationAr: result.explanation_ar,
    message: result.message,
  };
}


// =============================================
// Child Rewards
// =============================================

export async function getChildRewardDashboard() {
  const cookieStore = await cookies();
  const token = cookieStore.get(COOKIE_NAME)?.value;

  if (!token) {
    return {
      success: false,
      message: "Please log in again.",
      rewards: [],
    };
  }

  const admin = createAdminClient();

  const { data, error } = await admin.rpc(
    "get_child_reward_dashboard",
    {
      p_token: token,
    }
  );

  if (error) {
    console.error("Child rewards dashboard error:", error.message);

    return {
      success: false,
      message: "Unable to load rewards.",
      rewards: [],
    };
  }

  const rewards = (data ?? []).map((r: any) => ({
    rewardId: r.reward_id,
    rewardKey: r.reward_key,
    nameEn: r.name_en,
    nameAr: r.name_ar,
    descriptionEn: r.description_en,
    descriptionAr: r.description_ar,
    starsRequired: Number(r.stars_required),
    icon: r.icon,
    totalEarned: Number(r.total_earned),
    totalSpent: Number(r.total_spent),
    reservedStars: Number(r.reserved_stars),
    availableStars: Number(r.available_stars),
    canRedeem: Boolean(r.can_redeem),
    pendingCount: Number(r.pending_count),
  }));

  return {
    success: true,
    message: "",
    rewards,
  };
}

export async function requestChildReward(rewardId: string) {
  const uuidPattern =
    /^[0-9a-f]{8}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{12}$/i;

  if (!uuidPattern.test(rewardId)) {
    return {
      success: false,
      message: "Invalid reward.",
      availableStars: 0,
    };
  }

  const cookieStore = await cookies();
  const token = cookieStore.get(COOKIE_NAME)?.value;

  if (!token) {
    return {
      success: false,
      message: "Please log in again.",
      availableStars: 0,
    };
  }

  const admin = createAdminClient();

  const { data, error } = await admin.rpc(
    "request_child_reward",
    {
      p_token: token,
      p_reward_id: rewardId,
      p_child_gift_description: null,
    }
  );

  if (error) {
    console.error("Child reward request error:", error.message);

    return {
      success: false,
      message: "Unable to submit reward request.",
      availableStars: 0,
    };
  }

  const result = Array.isArray(data) ? data[0] : data;

  if (!result) {
    return {
      success: false,
      message: "No response received.",
      availableStars: 0,
    };
  }

  if (result.success) {
    revalidatePath("/kids/home");
  }

  return {
    success: Boolean(result.success),
    message: result.message || "",
    redemptionId: result.redemption_id,
    availableStars: Number(result.available_stars || 0),
  };
}


// =============================================
// Child Profile
// =============================================

export async function getChildProfileDashboard() {
  const cookieStore = await cookies();
  const token = cookieStore.get(COOKIE_NAME)?.value;

  if (!token) {
    return {
      success: false,
      message: "Please log in again.",
      profile: null,
    };
  }

  const admin = createAdminClient();

  const { data, error } = await admin.rpc(
    "get_child_profile_dashboard",
    { p_token: token }
  );

  if (error) {
    console.error("Child profile dashboard error:", error.message);

    return {
      success: false,
      message: "Unable to load your profile.",
      profile: null,
    };
  }

  const result = Array.isArray(data) ? data[0] : data;

  if (!result) {
    return {
      success: false,
      message: "Profile not found.",
      profile: null,
    };
  }

  return {
    success: true,
    message: "",
    profile: {
      displayName: result.display_name,
      avatar: result.avatar,
      createdAt: result.created_at,
      tasksCompleted: Number(result.tasks_completed || 0),
      taskStars: Number(result.task_stars || 0),
      quizQuestionsAnswered: Number(result.quiz_questions_answered || 0),
      correctAnswers: Number(result.correct_answers || 0),
      quizStars: Number(result.quiz_stars || 0),
      totalActivities: Number(result.total_activities || 0),
      activeDays: Number(result.active_days || 0),
      totalEarned: Number(result.total_earned || 0),
    },
  };
}

export async function updateChildAvatar(avatar: string) {
  const validAvatars = [
    "hero-01",
    "hero-02",
    "hero-03",
    "hero-04",
    "hero-05",
    "hero-06",
    "hero-07",
    "hero-08",
    "hero-09",
    "hero-10",
  ];

  if (!validAvatars.includes(avatar)) {
    return {
      success: false,
      message: "Invalid avatar selection.",
    };
  }

  const cookieStore = await cookies();
  const token = cookieStore.get(COOKIE_NAME)?.value;

  if (!token) {
    return {
      success: false,
      message: "Please log in again.",
    };
  }

  const admin = createAdminClient();

  const { data, error } = await admin.rpc(
    "update_child_avatar",
    {
      p_token: token,
      p_avatar: avatar,
    }
  );

  if (error || data !== true) {
    console.error("Child avatar update error:", error?.message);

    return {
      success: false,
      message: "Unable to update your avatar. Please try again.",
    };
  }

  revalidatePath("/kids/home");

  return {
    success: true,
    message: "Avatar updated successfully.",
  };
}


export async function getChildStreakStatus() {
  const cookieStore = await cookies();
  const token = cookieStore.get(COOKIE_NAME)?.value;

  if (!token) {
    return {
      success: false,
      message: "Please log in again.",
      dayStreak: 0,
      lastActivityDate: null,
    };
  }

  const admin = createAdminClient();

  const { data, error } = await admin.rpc(
    "get_child_streak_status",
    { p_token: token }
  );

  if (error) {
    console.error("Child streak status error:", error.message);

    return {
      success: false,
      message: "Unable to load your streak.",
      dayStreak: 0,
      lastActivityDate: null,
    };
  }

  const result = Array.isArray(data) ? data[0] : data;

  if (!result) {
    return {
      success: false,
      message: "No streak information returned.",
      dayStreak: 0,
      lastActivityDate: null,
    };
  }

  return {
    success: true,
    message: "",
    dayStreak: Number(result.day_streak || 0),
    lastActivityDate: result.last_activity_date || null,
  };
}


// =============================================
// Global Leaderboard and Ramadan Tournament
// =============================================

export type CompetitionType = "global" | "ramadan";

export type CompetitionEntry = {
  rank: number;
  nickname: string;
  avatar: string | null;
  stars: number;
};

export async function getCompetitionLeaderboard(
  competition: CompetitionType
): Promise<{
  success: boolean;
  message: string;
  entries: CompetitionEntry[];
}> {
  if (competition !== "global" && competition !== "ramadan") {
    return {
      success: false,
      message: "Invalid competition.",
      entries: [],
    };
  }

  const cookieStore = await cookies();
  const token = cookieStore.get(COOKIE_NAME)?.value;

  if (!token) {
    return {
      success: false,
      message: "Please log in again.",
      entries: [],
    };
  }

  const admin = createAdminClient();

  const { data, error } = await admin.rpc(
    "get_public_competition_leaderboard",
    {
      p_competition: competition,
      p_token: token,
    }
  );

  if (error) {
    console.error("Competition leaderboard error:", error.message);

    return {
      success: false,
      message: "Unable to load the leaderboard.",
      entries: [],
    };
  }

  const entries: CompetitionEntry[] = (data ?? []).map((row: any) => ({
    rank: Number(row.leaderboard_rank || 0),
    nickname: row.nickname || "Hero",
    avatar: row.avatar || null,
    stars: Number(row.stars || 0),
  }));

  return {
    success: true,
    message: "",
    entries,
  };
}
