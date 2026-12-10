
"use server";

import { createClient } from "@/lib/supabase/server";
import { cookies } from "next/headers";
import { redirect } from "next/navigation";
import { revalidatePath } from "next/cache";

const COOKIE_NAME = "ramadan_child_session";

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
