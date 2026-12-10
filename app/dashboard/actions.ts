
"use server";

import { redirect } from "next/navigation";
import { createClient } from "@/lib/supabase/server";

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
