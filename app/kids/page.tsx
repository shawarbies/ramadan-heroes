
import { loginChild } from "../kids/actions";
import Link from "next/link";
import { cookies } from "next/headers";

export default async function KidsLoginPage({
  searchParams,
}: {
  searchParams: Promise<{ error?: string }>;
}) {
  const params = await searchParams;
  const cookieStore = await cookies();
  const isArabic = cookieStore.get("ramadan_language")?.value === "ar";

  return (
    <main className="min-h-screen flex items-center justify-center p-6">
      <div className="w-full max-w-md rounded-3xl bg-white p-8 shadow-xl">
        <div className="mb-6 text-center">
          <div className="text-5xl mb-3">🌙</div>
          <h1 className="text-3xl font-bold">
            {isArabic ? "مرحباً يا بطل!" : "Hello, Hero!"}
          </h1>
          <p className="mt-2 text-gray-600">
            {isArabic
              ? "سجّل الدخول وواصل رحلتك الرمضانية"
              : "Sign in and continue your Ramadan adventure"}
          </p>
        </div>

        {params.error && (
          <p className="mb-4 rounded-xl bg-red-50 p-3 text-red-700">
            {isArabic ? "اسم المستخدم أو الرقم السري غير صحيح." : params.error}
          </p>
        )}

        <form action={loginChild} className="space-y-4">
          <div>
            <label className="mb-1 block font-semibold">
              {isArabic ? "اسم المستخدم" : "Username"}
            </label>
            <input
              name="username"
              required
              autoComplete="username"
              className="w-full rounded-xl border p-3"
              placeholder={isArabic ? "اسم المستخدم" : "Enter your username"}
            />
          </div>

          <div>
            <label className="mb-1 block font-semibold">
              {isArabic ? "الرقم السري المكون من 6 أرقام" : "6-digit PIN"}
            </label>
            <input
              name="pin"
              type="password"
              inputMode="numeric"
              pattern="[0-9]{6}"
              maxLength={6}
              required
              autoComplete="current-password"
              className="w-full rounded-xl border p-3"
              placeholder="••••••"
            />
          </div>

          <button
            type="submit"
            className="w-full rounded-xl bg-purple-600 p-3 font-bold text-white"
          >
            {isArabic ? "دخول" : "Log In"}
          </button>
        </form>

        <div className="mt-6 text-center">
          <Link href="/login" className="text-sm text-purple-700 underline">
            {isArabic ? "دخول الوالدين" : "Parent Login"}
          </Link>
        </div>
      </div>
    </main>
  );
}
