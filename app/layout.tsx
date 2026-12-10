
import type { Metadata } from "next";
import { cookies } from "next/headers";
import "./globals.css";
import LanguageProvider from "./language-provider";

export const metadata: Metadata = {
  title: "Ramadan Heroes",
  description: "A joyful Ramadan journey for the whole family.",
};

export default async function RootLayout({
  children,
}: {
  children: React.ReactNode;
}) {
  const cookieStore = await cookies();

  const initialLanguage =
    cookieStore.get("ramadan_language")?.value === "ar"
      ? "ar"
      : "en";

  return (
    <html
      lang={initialLanguage}
      dir={initialLanguage === "ar" ? "rtl" : "ltr"}
    >
      <body>
        <LanguageProvider initialLanguage={initialLanguage}>
          {children}
        </LanguageProvider>
      </body>
    </html>
  );
}
