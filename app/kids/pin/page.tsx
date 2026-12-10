
import Link from "next/link";
import { redirect } from "next/navigation";
import { createClient } from "@/lib/supabase/server";
import { verifyChildPin } from "../actions";

export default async function PinPage({
  searchParams,
}: {
  searchParams: Promise<{ childId?: string; error?: string }>;
}) {
  const params = await searchParams;
  const childId = params.childId;

  if (!childId) redirect("/kids");

  const supabase = await createClient();

  const {
    data: { user },
  } = await supabase.auth.getUser();

  if (!user) redirect("/login");

  const { data: child } = await supabase
    .from("child_profiles")
    .select("id,display_name,avatar")
    .eq("id", childId)
    .maybeSingle();

  if (!child) redirect("/kids");

  return (
    <main className="kids-page">
      <section className="kids-panel pin-panel">
        <Link href="/kids" className="back-link">
          ← Choose another hero
        </Link>

        <div className="pin-avatar">{child.avatar}</div>
        <p className="kids-eyebrow">WELCOME BACK</p>
        <h1>Hello, {child.display_name}!</h1>
        <p className="kids-intro">
          Enter your secret six-digit PIN to continue.
        </p>

        {params.error && (
          <div className="pin-error">{params.error}</div>
        )}

        <form action={verifyChildPin} className="pin-form">
          <input type="hidden" name="childId" value={child.id} />

          <label htmlFor="child-pin">Your secret PIN</label>
          <input
            id="child-pin"
            name="pin"
            type="password"
            inputMode="numeric"
            pattern="[0-9]{6}"
            minLength={6}
            maxLength={6}
            autoComplete="off"
            placeholder="••••••"
            required
          />

          <button type="submit">Let's Go! ✨</button>
        </form>

        <p className="pin-help">
          Forgot your PIN? Ask your parent for help.
        </p>
      </section>
    </main>
  );
}
