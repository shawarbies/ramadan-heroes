
"use server";

import { createClient } from "@/lib/supabase/server";
import { cookies } from "next/headers";
import { redirect } from "next/navigation";

const COOKIE_NAME = "ramadan_child_session";

const value = (x: FormDataEntryValue | null) =>
  typeof x === "string" ? x.trim() : "";

export async function verifyChildPin(fd: FormData) {
  const childId = value(fd.get("childId"));
  const pin = value(fd.get("pin"));

  if (!childId || !/^[0-9]{6}$/.test(pin)) {
    redirect(
      `/kids/pin?childId=${encodeURIComponent(childId)}&error=Enter%20a%20valid%206-digit%20PIN`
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
      `/kids/pin?childId=${encodeURIComponent(childId)}&error=${encodeURIComponent(
        error?.message?.includes("Too many")
          ? "Too many attempts. Please try again later."
          : "That PIN is not correct. Please try again."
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
