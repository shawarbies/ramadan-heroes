
import Link from "next/link";
import { cookies } from "next/headers";
import { loginChild } from "./actions";

export default async function KidsPage({
  searchParams,
}: {
  searchParams: Promise<{ error?: string }>;
}) {
  const params = await searchParams;
  const cookieStore = await cookies();
  const ar = cookieStore.get("ramadan_language")?.value === "ar";

  return (
    <main className="kids-page">
      <section className="kids-panel">
        <div className="kids-brand">
          🌙 RAMADAN <strong>HEROES ✦</strong>
        </div>

        <p className="kids-eyebrow">
          {ar ? "مرحباً بعودتك أيها البطل!" : "WELCOME BACK, LITTLE HERO!"}
        </p>

        <h1>
          {ar ? "هل أنت مستعد للمغامرة؟" : "Ready for your adventure?"}
        </h1>

        <p className="kids-intro">
          {ar
            ? "أدخل اسم المستخدم والرقم السري لمتابعة رحلتك الرمضانية."
            : "Enter your username and secret PIN to continue your Ramadan journey."}
        </p>

        {params.error && (
          <div className="error" role="alert">
            {params.error}
          </div>
        )}

        <form action={loginChild} className="kids-login-form">
          <label>
            {ar ? "اسم المستخدم" : "Your username"}
            <input
              name="username"
              type="text"
              placeholder="e.g. sophia"
              autoComplete="username"
              autoCapitalize="none"
              minLength={3}
              maxLength={20}
              pattern="[a-zA-Z0-9_]{3,20}"
              required
              dir="ltr"
            />
          </label>

          <label>
            {ar ? "الرقم السري المكون من 6 أرقام" : "Your 6-digit PIN"}
            <input
              name="pin"
              type="password"
              placeholder={ar ? "أدخل الرقم السري" : "Enter your PIN"}
              inputMode="numeric"
              autoComplete="current-password"
              pattern="[0-9]{6}"
              minLength={6}
              maxLength={6}
              required
              dir="ltr"
            />
          </label>

          <button type="submit" className="wide">
            {ar ? "🌟 ابدأ مغامرتي" : "🌟 Start My Adventure"}
          </button>
        </form>

        <p className="tiny">
          {ar
            ? "اطلب المساعدة من والديك إذا نسيت اسم المستخدم أو الرقم السري."
            : "Ask your parent if you need help with your username or PIN."}
        </p>

        <Link href="/login" className="parent-link">
          {ar ? "مساحة الوالدين" : "Parent Space"}
        </Link>

        <p className="tiny">
          <Link href="/">
            {ar ? "العودة إلى الصفحة الرئيسية" : "Back to welcome page"}
          </Link>
        </p>
      </section>
    </main>
  );
}
