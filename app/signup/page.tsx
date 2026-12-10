
import Link from "next/link";
import { cookies } from "next/headers";
import { signup } from "../actions";

export default async function Page({
  searchParams,
}: {
  searchParams: Promise<{ error?: string }>;
}) {
  const p = await searchParams;
  const cookieStore = await cookies();
  const ar = cookieStore.get("ramadan_language")?.value === "ar";

  return (
    <main className="auth">
      <section className="card">
        <div className="brand">
          RAMADAN<br />
          <b>HEROES ✦</b>
        </div>

        <h1>{ar ? "أنشئ حساب عائلتك" : "Create your family"}</h1>

        <p>
          {ar
            ? "حساب واحد للوالدين وعدة أبطال صغار."
            : "One parent account, multiple little heroes."}
        </p>

        {p.error && <aside className="error">{p.error}</aside>}

        <form action={signup}>
          <label>
            {ar ? "اسم الوالد" : "Parent name"}
            <input name="parentName" required maxLength={80} />
          </label>

          <label>
            {ar ? "اسم العائلة" : "Family name"}
            <input name="familyName" required maxLength={80} />
          </label>

          <label>
            {ar ? "البريد الإلكتروني" : "Email"}
            <input
              name="email"
              type="email"
              required
              autoComplete="email"
              dir="ltr"
            />
          </label>

          <label>
            {ar ? "كلمة المرور (10 أحرف على الأقل)" : "Password (10+ characters)"}
            <input
              name="password"
              type="password"
              minLength={10}
              required
              autoComplete="new-password"
              dir="ltr"
            />
          </label>

          <button>
            {ar ? "إنشاء حساب العائلة ✨" : "Create family account ✨"}
          </button>
        </form>

        <small>
          {ar ? "لديك حساب بالفعل؟ " : "Already registered? "}
          <Link href="/login">
            {ar ? "تسجيل الدخول" : "Sign in"}
          </Link>
        </small>
      </section>
    </main>
  );
}
