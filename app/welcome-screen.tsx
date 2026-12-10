
"use client";

import Link from "next/link";
import { useLanguage } from "./language-provider";

export default function WelcomeScreen() {
  const { language, setLanguage } = useLanguage();
  const arabic = language === "ar";

  return (
    <main className="welcome-page">
      <section className="welcome-panel">
        <div className="welcome-brand">
          🌙 RAMADAN
          <strong>HEROES ✦</strong>
        </div>

        <div className="welcome-language">
          <span>{arabic ? "اختر اللغة" : "Choose your language"}</span>

          <div className="language-options">
            <button
              type="button"
              className={!arabic ? "selected" : ""}
              onClick={() => setLanguage("en")}
            >
              English
            </button>

            <button
              type="button"
              className={arabic ? "selected" : ""}
              onClick={() => setLanguage("ar")}
            >
              العربية
            </button>
          </div>
        </div>

        <div className="welcome-heading">
          <p className="kids-eyebrow">
            {arabic ? "مغامرتك الرمضانية تبدأ هنا" : "YOUR RAMADAN ADVENTURE STARTS HERE"}
          </p>

          <h1>
            {arabic
              ? "مرحباً بكم في أبطال رمضان!"
              : "Welcome to Ramadan Heroes!"}
          </h1>

          <p>
            {arabic
              ? "رحلة مليئة بالخير والتحديات والمكافآت!"
              : "A journey full of good deeds, challenges and rewards!"}
          </p>
        </div>

        <div className="welcome-choices">
          <Link href="/login" className="welcome-choice parent-choice">
            <span className="welcome-icon">👨‍👩‍👧</span>
            <strong>{arabic ? "مساحة الوالدين" : "Parent Space"}</strong>
            <small>
              {arabic
                ? "إدارة العائلة وحسابات الأطفال"
                : "Manage your family and children's accounts"}
            </small>
            <span className="welcome-arrow">←</span>
          </Link>

          <Link href="/kids" className="welcome-choice child-choice">
            <span className="welcome-icon">🦸</span>
            <strong>{arabic ? "دخول الأبطال" : "Child Login"}</strong>
            <small>
              {arabic
                ? "ابدأ مغامرتك الرمضانية"
                : "Start your Ramadan adventure"}
            </small>
            <span className="welcome-arrow">←</span>
          </Link>
        </div>

        <p className="welcome-footer">
          {arabic
            ? "كل عمل خير يجعلك بطلاً! ⭐"
            : "Every good deed makes you a hero! ⭐"}
        </p>
      </section>
    </main>
  );
}
