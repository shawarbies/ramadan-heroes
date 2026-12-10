
import Link from "next/link";
import { redirect } from "next/navigation";
import { createClient } from "@/lib/supabase/server";

export default async function KidsPage() {
  const supabase = await createClient();

  const {
    data: { user },
  } = await supabase.auth.getUser();

  if (!user) redirect("/login");

  const { data: family } = await supabase
    .from("families")
    .select("id,name")
    .eq("created_by", user.id)
    .maybeSingle();

  if (!family) redirect("/dashboard");

  const { data: children, error } = await supabase
    .from("child_profiles")
    .select("id,display_name,avatar,birth_year")
    .eq("family_id", family.id)
    .order("created_at");

  if (error) {
    return <main className="kids-page">
      <section className="kids-panel">
        <h1>Something went wrong</h1>
        <p>We couldn't load your family members.</p>
        <Link href="/dashboard">Back to Parent Space</Link>
      </section>
    </main>;
  }

  return (
    <main className="kids-page">
      <section className="kids-panel">
        <div className="kids-brand">
          🌙 RAMADAN <strong>HEROES ✦</strong>
        </div>

        <p className="kids-eyebrow">WELCOME, LITTLE HEROES</p>
        <h1>Who's ready for an adventure?</h1>
        <p className="kids-intro">
          Choose your profile to start your Ramadan journey.
        </p>

        <div className="hero-picker">
          {children?.map((child) => (
            <Link
              key={child.id}
              href={`/kids/pin?childId=${child.id}`}
              className="hero-choice"
            >
              <span className="hero-avatar">{child.avatar}</span>
              <strong>{child.display_name}</strong>
              <small>Start adventure ✨</small>
            </Link>
          ))}
        </div>

        {!children?.length && (
          <p>No child profiles yet. Ask a parent to add one.</p>
        )}

        <Link href="/dashboard" className="parent-link">
          Parent Space
        </Link>
      </section>
    </main>
  );
}
