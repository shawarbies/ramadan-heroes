
import Link from "next/link";
import { redirect } from "next/navigation";
import { cookies } from "next/headers";
import { createClient } from "@/lib/supabase/server";
import { logout } from "../actions";
import {
  makeFamily,
  addChild,
  getParentFamilyProgress,
  updateChildCompetitionConsent,
} from "./actions";
import SubmitButton from "./submit-button";
import RewardsSection from "./rewards-section";
import AvatarPicker from "@/components/avatar-picker";
import HeroAvatar from "@/components/hero-avatar";

type ProgressChild = {
  child_id: string;
  display_name: string;
  username: string;
  avatar: string | null;
  lifetime_stars: number | string;
  available_stars: number | string;
  day_streak: number;
  active_days: number;
  tasks_completed: number;
  correct_answers: number;
  quiz_questions_answered: number;
  streak_bonus_stars: number;
  pending_reward_requests: number;
};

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

  const [{ data: profile }, { data: family }] = await Promise.all([
    s.from("parent_profiles")
      .select("display_name")
      .eq("id", user.id)
      .maybeSingle(),

    s.from("families")
      .select("id,name")
      .eq("created_by", user.id)
      .maybeSingle(),
  ]);

  const [childrenResult, progressResult, consentResult] = family
    ? await Promise.all([
        s.from("child_profiles")
          .select("id,display_name,username,birth_year,avatar,created_at")
          .eq("family_id", family.id)
          .order("created_at"),

        getParentFamilyProgress(),

        s.from("child_competition_consents")
          .select("child_id,is_enabled")
          .eq("family_id", family.id),
      ])
    : [
        { data: [], error: null },
        { success: true, message: "", children: [] },
        { data: [], error: null },
      ];

  const children = childrenResult.data ?? [];

  const progressChildren: ProgressChild[] = progressResult.success
    ? (progressResult.children as ProgressChild[])
    : [];

  const consentByChild = new Map(
    (consentResult.data ?? []).map((consent) => [
      consent.child_id,
      consent.is_enabled,
    ])
  );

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
          {ar
            ? "حدث خطأ. يرجى مراجعة البيانات والمحاولة مرة أخرى."
            : p.error}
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
          {/* FAMILY INFORMATION */}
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

          {/* FAMILY MEMBERS AND COMPETITION CONSENT */}
          <section className="card">
            <small>{ar ? "أفراد العائلة" : "FAMILY MEMBERS"}</small>

            <h2>
              {ar ? "أبطالك الصغار" : "Your little heroes"} (
              {children.length})
            </h2>

            <div className="members">
              {children.map((c) => {
                const competitionEnabled =
                  consentByChild.get(c.id) === true;

                return (
                  <article key={c.id}>
                    <HeroAvatar avatar={c.avatar} size={64} />

                    <strong>{c.display_name}</strong>
                    <small dir="ltr">@{c.username}</small>

                    <small>
                      {c.birth_year || (ar ? "بطل رمضان" : "Ramadan Hero")}
                    </small>

                    <div
                      style={{
                        marginTop: "12px",
                        paddingTop: "12px",
                        borderTop: "1px solid rgba(140,120,180,0.2)",
                        width: "100%",
                      }}
                    >
                      <strong>
                        🏆 {ar ? "مسابقات رمضان" : "Ramadan Competitions"}
                      </strong>

                      <p className="tiny">
                        {ar
                          ? "السماح لهذا الطفل بالمشاركة في لوحة المتصدرين العالمية وبطولة رمضان باستخدام اسمه المستعار وصورته الرمزية."
                          : "Allow this child to participate in the Global Leaderboard and Ramadan Tournament using their nickname and avatar."}
                      </p>

                      <p
                        style={{
                          fontWeight: 600,
                          color: competitionEnabled ? "#16834a" : "#777",
                          margin: "8px 0",
                        }}
                      >
                        {competitionEnabled
                          ? ar
                            ? "✓ المشاركة مفعلة"
                            : "✓ Participation enabled"
                          : ar
                            ? "المشاركة غير مفعلة"
                            : "Participation disabled"}
                      </p>

                      <form
                        action={async () => {
                          "use server";
                          await updateChildCompetitionConsent(
                            c.id,
                            !competitionEnabled
                          );
                        }}
                      >
                        <button
                          type="submit"
                          className={
                            competitionEnabled ? "secondary" : "journey-button"
                          }
                        >
                          {competitionEnabled
                            ? ar
                              ? "إيقاف المشاركة"
                              : "Disable participation"
                            : ar
                              ? "السماح بالمشاركة"
                              : "Allow participation"}
                        </button>
                      </form>
                    </div>
                  </article>
                );
              })}
            </div>

            <p className="tiny">
              {ar
                ? "المشاركة اختيارية. لن تظهر بيانات الطفل في المسابقات إلا بعد موافقة ولي الأمر. سيتم استخدام الاسم المستعار والصورة الرمزية فقط."
                : "Participation is optional. A child will not appear in competitions until a parent gives consent. Only the child's nickname and avatar will be used."}
            </p>
          </section>

          {/* CHILD PROGRESS */}
          <section className="card">
            <small>{ar ? "متابعة التقدم" : "PROGRESS TRACKER"}</small>

            <h2>
              {ar ? "🏆 تقدم أبطالك" : "🏆 Your Heroes' Progress"}
            </h2>

            <p>
              {ar
                ? "تابع إنجازات أطفالك ومستوياتهم ونشاطهم."
                : "Follow your children's achievements, levels and activity."}
            </p>

            {!progressResult.success ? (
              <p className="error">
                {ar
                  ? "تعذر تحميل بيانات التقدم. يرجى تحديث الصفحة."
                  : "Unable to load progress data. Please refresh the page."}
              </p>
            ) : progressChildren.length === 0 ? (
              <p className="tiny">
                {ar
                  ? "سيظهر تقدم أطفالك هنا بمجرد بدء استخدام التطبيق."
                  : "Your children's progress will appear here once they start using the app."}
              </p>
            ) : (
              <div
                style={{
                  display: "grid",
                  gridTemplateColumns: "repeat(auto-fit, minmax(250px, 1fr))",
                  gap: "16px",
                  marginTop: "20px",
                }}
              >
                {progressChildren.map((c) => {
                  const lifetimeStars = Number(c.lifetime_stars ?? 0);
                  const availableStars = Number(c.available_stars ?? 0);
                  const level = Math.floor(lifetimeStars / 500) + 1;
                  const levelProgress = lifetimeStars % 500;
                  const progressPercent = (levelProgress / 500) * 100;

                  return (
                    <article
                      key={c.child_id}
                      style={{
                        border: "1px solid rgba(140,120,180,0.25)",
                        borderRadius: "16px",
                        padding: "16px",
                        background: "rgba(255,255,255,0.55)",
                      }}
                    >
                      <div
                        style={{
                          display: "flex",
                          alignItems: "center",
                          gap: "12px",
                          marginBottom: "16px",
                        }}
                      >
                        <HeroAvatar avatar={c.avatar} size={56} />

                        <div>
                          <strong>{c.display_name}</strong>
                          <div>
                            <small dir="ltr">@{c.username}</small>
                          </div>
                          <small>
                            {ar ? `المستوى ${level}` : `Level ${level}`} ⭐
                          </small>
                        </div>
                      </div>

                      <div
                        style={{
                          display: "flex",
                          justifyContent: "space-between",
                          gap: "8px",
                          marginBottom: "6px",
                        }}
                      >
                        <strong>
                          {ar ? "التقدم للمستوى التالي" : "Next level"}
                        </strong>
                        <small dir="ltr">{levelProgress} / 500</small>
                      </div>

                      <div
                        style={{
                          height: "10px",
                          background: "rgba(120,100,150,0.15)",
                          borderRadius: "20px",
                          overflow: "hidden",
                          marginBottom: "16px",
                        }}
                      >
                        <div
                          style={{
                            height: "100%",
                            width: `${progressPercent}%`,
                            background: "linear-gradient(90deg, #f5b942, #f08b54)",
                            borderRadius: "20px",
                          }}
                        />
                      </div>

                      <div
                        style={{
                          display: "grid",
                          gridTemplateColumns: "1fr 1fr",
                          gap: "10px",
                        }}
                      >
                        <div>
                          <small>
                            {ar ? "إجمالي النجوم" : "Lifetime stars"}
                          </small>
                          <div>
                            <strong>⭐ {lifetimeStars}</strong>
                          </div>
                        </div>

                        <div>
                          <small>
                            {ar ? "النجوم المتاحة" : "Available stars"}
                          </small>
                          <div>
                            <strong>💰 {availableStars}</strong>
                          </div>
                        </div>

                        <div>
                          <small>
                            {ar ? "التتابع الحالي" : "Day streak"}
                          </small>
                          <div>
                            <strong>
                              🔥 {Number(c.day_streak ?? 0)}{" "}
                              {ar ? "يوم" : "days"}
                            </strong>
                          </div>
                        </div>

                        <div>
                          <small>
                            {ar ? "أيام النشاط" : "Active days"}
                          </small>
                          <div>
                            <strong>
                              📅 {Number(c.active_days ?? 0)}
                            </strong>
                          </div>
                        </div>

                        <div>
                          <small>
                            {ar ? "المهام المكتملة" : "Tasks completed"}
                          </small>
                          <div>
                            <strong>
                              ✅ {Number(c.tasks_completed ?? 0)}
                            </strong>
                          </div>
                        </div>

                        <div>
                          <small>
                            {ar ? "إجابات صحيحة" : "Correct quiz answers"}
                          </small>
                          <div>
                            <strong>
                              🧠 {Number(c.correct_answers ?? 0)} /{" "}
                              {Number(c.quiz_questions_answered ?? 0)}
                            </strong>
                          </div>
                        </div>

                        <div>
                          <small>
                            {ar ? "مكافآت التتابع" : "Streak bonus stars"}
                          </small>
                          <div>
                            <strong>
                              🎁 {Number(c.streak_bonus_stars ?? 0)}
                            </strong>
                          </div>
                        </div>

                        <div>
                          <small>
                            {ar ? "طلبات مكافآت معلقة" : "Pending rewards"}
                          </small>
                          <div>
                            <strong>
                              🎯 {Number(c.pending_reward_requests ?? 0)}
                            </strong>
                          </div>
                        </div>
                      </div>
                    </article>
                  );
                })}
              </div>
            )}
          </section>

          {/* REWARDS */}
          <RewardsSection language={ar ? "ar" : "en"} />

          {/* ADD A LITTLE HERO */}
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
                {ar ? "اختار بطلك الصغير ⭐" : "Choose your little hero ⭐"}
                <AvatarPicker name="avatar" defaultValue="hero-01" />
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
        </>
      )}
    </main>
  );
}
