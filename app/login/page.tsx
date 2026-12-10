
import Link from "next/link";
import { cookies } from "next/headers";
import { login } from "../actions";

export default async function Page({
  searchParams,
}: {
  searchParams: Promise<{ error?: string; message?: string }>;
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

        <h1>{ar ? "مرحباً بعودتك!" : "Welcome back!"}</h1>

        <p>
          {ar
            ? "سجّل الدخول إلى حساب عائلتك."
            : "Sign in to your family account."}
        </p>

        {p.error && <aside className="error">{p.error}</aside>}
        {p.message && <aside>{p.message}</aside>}

        <form action={login}>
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
            {ar ? "كلمة المرور" : "Password"}
            <input
              name="password"
              type="password"
              required
              autoComplete="current-password"
              dir="ltr"
            />
          </label>

          <button>
            {ar ? "تسجيل الدخول ✨" : "Sign in ✨"}
          </button>
        </form>

        <small>
          {ar ? "ليس لديك حساب؟ " : "New here? "}
          <Link href="/signup">
            {ar ? "أنشئ حساب عائلتك" : "Create a family account"}
          </Link>
        </small>

        <p className="tiny">
          <Link href="/">
            {ar ? "العودة إلى الصفحة الرئيسية" : "Back to welcome page"}
          </Link>
        </p>
      </section>
    </main>
  );
}
