
"use server";

import { redirect } from "next/navigation";
import { createClient } from "@/lib/supabase/server";
import { createAdminClient } from "@/lib/supabase/admin";
import { revalidatePath } from "next/cache";

const v = (x: FormDataEntryValue | null) =>
  typeof x === "string" ? x.trim() : "";

export async function makeFamily(fd: FormData) {
  const s = await createClient();

  const {
    data: { user },
  } = await s.auth.getUser();

  if (!user) redirect("/login");

  const name = v(fd.get("familyName"));

  const { error } = await s.from("families").insert({
    name,
    created_by: user.id,
  });

  if (error) {
    redirect("/dashboard?error=" + encodeURIComponent(error.message));
  }

  redirect("/dashboard?message=Family%20space%20created");
}

export async function addChild(fd: FormData) {
  const s = await createClient();

  const {
    data: { user },
  } = await s.auth.getUser();

  if (!user) redirect("/login");

  const { data: family } = await s
    .from("families")
    .select("id")
    .eq("created_by", user.id)
    .maybeSingle();

  if (!family) {
    redirect("/dashboard?error=Create%20your%20family%20first");
  }

  const name = v(fd.get("name"));
  const username = v(fd.get("username")).toLowerCase();
  const pin = v(fd.get("pin"));
  const yearValue = v(fd.get("year"));
  const avatar = v(fd.get("avatar")) || "🌟";

  if (!name || name.length > 40) {
    redirect(
      "/dashboard?error=" +
        encodeURIComponent("Please enter a valid child name.")
    );
  }

  if (!/^[a-z0-9_]{3,20}$/.test(username)) {
    redirect(
      "/dashboard?error=" +
        encodeURIComponent(
          "Username must be 3–20 characters and contain only letters, numbers or underscores."
        )
    );
  }

  if (!/^[0-9]{6}$/.test(pin)) {
    redirect(
      "/dashboard?error=" +
        encodeURIComponent("PIN must be exactly 6 digits.")
    );
  }

  let birthYear: number | null = null;

  if (yearValue) {
    birthYear = Number(yearValue);

    if (
      !Number.isInteger(birthYear) ||
      birthYear < 2000 ||
      birthYear > new Date().getFullYear()
    ) {
      redirect(
        "/dashboard?error=" +
          encodeURIComponent("Please enter a valid birth year.")
      );
    }
  }

  // Check username availability.
  const { data: available, error: availabilityError } = await s.rpc(
    "is_child_username_available",
    {
      p_username: username,
    }
  );

  if (availabilityError) {
    console.error("Username availability error:", availabilityError.message);

    redirect(
      "/dashboard?error=" +
        encodeURIComponent("Unable to check username. Please try again.")
    );
  }

  if (!available) {
    redirect(
      "/dashboard?error=" +
        encodeURIComponent(
          `The username "${username}" is already taken. Please choose another one.`
        )
    );
  }

  // Create child with the new six-parameter function.
  const { error } = await s.rpc("parent_add_child", {
    p_family_id: family.id,
    p_display_name: name,
    p_birth_year: birthYear,
    p_avatar: avatar,
    p_pin: pin,
    p_username: username,
  });

  if (error) {
    console.error("Add child error:", error.message);

    redirect(
      "/dashboard?error=" +
        encodeURIComponent(
          error.message.includes("already taken")
            ? "This username was just taken. Please choose another one."
            : error.message
        )
    );
  }

  redirect(
    "/dashboard?message=" +
      encodeURIComponent(`Child profile created. Username: ${username}`)
  );
}

export async function getParentRewardRedemptions() {
  const s = await createClient();

  const {
    data: { user },
    error: authError,
  } = await s.auth.getUser();

  if (authError || !user) {
    return { success: false, message: "Not authenticated.", requests: [] };
  }

  const admin = createAdminClient();

  const { data, error } = await admin.rpc(
    "get_parent_reward_redemptions",
    {
      p_parent_id: user.id,
    }
  );

  if (error) {
    console.error("Get reward requests error:", error.message);

    return {
      success: false,
      message: "Unable to load reward requests.",
      requests: [],
    };
  }

  return {
    success: true,
    message: "",
    requests: data ?? [],
  };
}

export async function reviewRewardRequest(
  redemptionId: string,
  decision: "approved" | "declined",
  parentMessage?: string
) {
  const s = await createClient();

  const {
    data: { user },
    error: authError,
  } = await s.auth.getUser();

  if (authError || !user) {
    return { success: false, message: "Not authenticated." };
  }

  if (
    !redemptionId ||
    !["approved", "declined"].includes(decision)
  ) {
    return { success: false, message: "Invalid request." };
  }

  const message = (parentMessage ?? "").trim();

  if (message.length > 500) {
    return {
      success: false,
      message: "Message must be 500 characters or less.",
    };
  }

  const admin = createAdminClient();

  const { data, error } = await admin.rpc(
    "review_child_reward_redemption",
    {
      p_parent_id: user.id,
      p_redemption_id: redemptionId,
      p_decision: decision,
      p_parent_message: message || null,
    }
  );

  if (error) {
    console.error("Review reward request error:", error.message);

    return {
      success: false,
      message: "Unable to review reward request.",
    };
  }

  const result = data?.[0];

  if (!result?.success) {
    return {
      success: false,
      message: result?.message ?? "Request could not be reviewed.",
    };
  }

  revalidatePath("/dashboard");

  return {
    success: true,
    message: result.message,
  };
}


export async function getParentFamilyProgress() {
  const s = await createClient();

  const {
    data: { user },
    error: authError,
  } = await s.auth.getUser();

  if (authError || !user) {
    return {
      success: false,
      message: "Not authenticated.",
      children: [],
    };
  }

  const { data, error } = await s.rpc(
    "get_parent_family_progress"
  );

  if (error) {
    console.error("Get family progress error:", error.message);

    return {
      success: false,
      message: "Unable to load family progress.",
      children: [],
    };
  }

  return {
    success: true,
    message: "",
    children: data ?? [],
  };
}


export async function updateChildCompetitionConsent(
  childId: string,
  enabled: boolean
) {
  const s = await createClient();

  const {
    data: { user },
    error: authError,
  } = await s.auth.getUser();

  if (authError || !user) {
    return { success: false, message: "Not authenticated." };
  }

  if (
    typeof childId !== "string" ||
    !/^[0-9a-f]{8}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{12}$/i.test(childId) ||
    typeof enabled !== "boolean"
  ) {
    return { success: false, message: "Invalid request." };
  }

  // Confirm that the child belongs to this parent's family.
  const { data: child, error: childError } = await s
    .from("child_profiles")
    .select("id, family_id")
    .eq("id", childId)
    .maybeSingle();

  if (childError || !child) {
    return { success: false, message: "Child not found." };
  }

  const { data: family, error: familyError } = await s
    .from("families")
    .select("id")
    .eq("id", child.family_id)
    .eq("created_by", user.id)
    .maybeSingle();

  if (familyError || !family) {
    return { success: false, message: "Not authorized." };
  }

  const admin = createAdminClient();

  const { error } = await admin
    .from("child_competition_consents")
    .upsert(
      {
        child_id: child.id,
        family_id: child.family_id,
        consented_by: user.id,
        is_enabled: enabled,
        consented_at: enabled ? new Date().toISOString() : null,
        updated_at: new Date().toISOString(),
      },
      { onConflict: "child_id" }
    );

  if (error) {
    console.error("Update competition consent error:", error.message);

    return {
      success: false,
      message: "Unable to update competition consent.",
    };
  }

  revalidatePath("/dashboard");

  return {
    success: true,
    message: enabled
      ? "Competition participation enabled."
      : "Competition participation disabled.",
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
    rank: Number(row.leaderboard_rank),
    nickname: row.nickname,
    avatar: row.avatar,
    stars: Number(row.stars || 0),
  }));

  return {
    success: true,
    message: "",
    entries,
  };
}
