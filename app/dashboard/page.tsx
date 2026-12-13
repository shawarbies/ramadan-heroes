
import Link from "next/link";
import { redirect } from "next/navigation";
import { cookies } from "next/headers";
import { createClient } from "@/lib/supabase/server";
import { logout } from "../actions";
import { makeFamily, addChild } from "./actions";
import SubmitButton from "./submit-button";
import RewardsSection from "./rewards-section";

export default async function Page({
  searchParams,
}: {
  searchParams: Promise<{ error?: string; message?: string }>;
}) {
  const p = await searchParams;
  const cookieStore = await cookies();
  const ar = cookieStore.get("ramadan_language")?.value === "ar";
  const s = await createClient();

  const {
    data: { user },
  } = await s.auth.getUser();

  if (!user) redirect("/login");

  const [{ data: profile }, { data: family }, childrenResult] =
    await Promise.all([
      s.from("parent_profiles")
        .select("display_name")
        .eq("id", user.id)
        .maybeSingle(),

      s.from("families")
        .select("id,name")
        .eq("created_by", user.id)
        .maybeSingle(),

      s.from("child_profiles")
        .select("id,display_name,username,birth_year,avatar,created_at")
        .order("created_at"),
    ]);
    const children = childrenResult.data;
    
    console.log("DASHBOARD CHILDREN CHECK:", {
      userId: user.id,
      familyId: family?.id,
      childrenCount: children?.length,
      childrenError: childrenResult.error,
    });

  return (
    <main className="dash" dir={ar ? "rtl" : "ltr"}>
      <header>
        <div className="brand">
          RAMADAN<br />
          <b>HEROES ✦</b>
        </div>

        <form action={logout}>
          <button className="secondary">
            {ar ? "تسجيل الخروج" : "Sign out"}
          </button>
        </form>
      </header>

      <section className="hero">
        <small>{ar ? "مساحة الوالدين" : "PARENT SPACE"}</small>

        <h1>
          {ar ? "السلام عليكم" : "Assalamu Alaikum"}
          {profile?.display_name ? `, ${profile.display_name}` : ""}!
        </h1>

        <p>
          {ar
            ? "أنشئ مساحة عائلتك ورحّب بأبطالك الصغار."
            : "Set up your family and welcome your little heroes."}
        </p>

        <span>🌙</span>
      </section>

      {p.error && (
        <aside className="error">
          {ar ? "حدث خطأ. يرجى مراجعة البيانات والمحاولة مرة أخرى." : p.error}
        </aside>
      )}

      {p.message && (
        <aside>
          {ar ? "تم تنفيذ العملية بنجاح." : p.message}
        </aside>
      )}

      {!family ? (
        <section className="card">
          <h2>
            {ar ? "✨ أنشئ مساحة عائلتك" : "✨ Create your family space"}
          </h2>

          <form action={makeFamily}>
            <label>
              {ar ? "اسم العائلة" : "Family name"}
              <input
                name="familyName"
                required
                maxLength={80}
                placeholder={ar ? "عائلتي" : "My Family"}
              />
            </label>

            <button>
              {ar ? "إنشاء العائلة" : "Create family"}
            </button>
          </form>
        </section>
      ) : (
        <>
          <section className="card">
            <small>{ar ? "عائلتك" : "YOUR FAMILY"}</small>
            <h2>{family.name}</h2>

            <p>
              {ar
                ? "أضف ملفاً لكل طفل. سيكون لكل طفل اسم مستخدم فريد ورقم سري خاص مكون من 6 أرقام."
                : "Add a profile for each child. Each child will have a unique username and private six-digit PIN."}
            </p>

            <Link href="/kids" className="journey-button">
              🌟 {ar ? "فتح تسجيل دخول الأطفال" : "Open Child Login"}
            </Link>
          </section>

          <section className="card">
            <h2>
              {ar ? "🌟 أضف بطلاً صغيراً" : "🌟 Add a little hero"}
            </h2>

            <form action={addChild} className="grid">
              <label>
                {ar ? "اسم الطفل" : "Child's first name"}
                <input
                  name="name"
                  required
                  maxLength={40}
                  placeholder={ar ? "اسم الطفل" : "Sophia"}
                />
              </label>

              <label>
                {ar ? "اسم المستخدم" : "Child's username"}
                <input
                  name="username"
                  type="text"
                  required
                  minLength={3}
                  maxLength={20}
                  pattern="[a-zA-Z0-9_]{3,20}"
                  autoComplete="off"
                  autoCapitalize="none"
                  placeholder="sophia"
                  dir="ltr"
                />
              </label>

              <p className="tiny">
                {ar
                  ? "يجب أن يكون اسم المستخدم فريداً في تطبيق أبطال رمضان. استخدم من 3 إلى 20 حرفاً أو رقماً أو شرطة سفلية."
                  : "Usernames are unique across Ramadan Heroes. Use 3–20 letters, numbers or underscores."}
              </p>

              <label>
                {ar ? "سنة الميلاد (اختياري)" : "Birth year (optional)"}
                <input
                  name="year"
                  type="number"
                  min="2000"
                  max={new Date().getFullYear()}
                />
              </label>

              <label>
                {ar ? "الصورة الرمزية" : "Avatar"}
                <select name="avatar" defaultValue="👧🏻">
                  <option>👧🏻</option>
                  <option>👦🏻</option>
                  <option>🧒🏻</option>
                  <option>🦸🏻‍♀️</option>
                  <option>🦸🏻‍♂️</option>
                  <option>🌟</option>
                </select>
              </label>

              <label>
                {ar ? "الرقم السري المكون من 6 أرقام" : "6-digit child PIN"}
                <input
                  name="pin"
                  type="password"
                  inputMode="numeric"
                  pattern="[0-9]{6}"
                  minLength={6}
                  maxLength={6}
                  autoComplete="new-password"
                  required
                  dir="ltr"
                />
              </label>

              <SubmitButton />
            </form>

            <p className="tiny">
              {ar
                ? "يمكن للوالدين إعادة تعيين الرقم السري للطفل. لا تستخدم رقم PIN الخاص بالبنك أو الجهاز."
                : "Parents can reset a child's PIN. Never reuse a bank or device PIN."}
            </p>
          </section>

          <section className="card">
            <small>{ar ? "أفراد العائلة" : "FAMILY MEMBERS"}</small>

            <h2>
              {ar ? "أبطالك الصغار" : "Your little heroes"} ({children?.length ?? 0})
            </h2>

            <div className="members">
              {children?.map((c) => (
                <article key={c.id}>
                  <b>{c.avatar}</b>
                  <strong>{c.display_name}</strong>
                  <small dir="ltr">@{c.username}</small>
                  <small>
                    {c.birth_year || (ar ? "بطل رمضان" : "Ramadan Hero")}
                  </small>
                </article>
              ))}
            </div>
          </section>

          <RewardsSection language={ar ? "ar" : "en"} />
        </>
      )}
    </main>
  );
}
