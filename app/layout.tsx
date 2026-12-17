import type { Metadata } from "next";
import { cookies } from "next/headers";
import "./globals.css";
import LanguageProvider from "./language-provider";

export const metadata: Metadata = {
  title: "Ramadan Heroes",
  description: "A joyful Ramadan journey for the whole family.",
  manifest: "/manifest.webmanifest",
  icons: {
    icon: [
      { url: "/favicon-32.png", sizes: "32x32", type: "image/png" },
      { url: "/favicon-16.png", sizes: "16x16", type: "image/png" },
    ],
    apple: [
      {
        url: "/apple-touch-icon.png?v=2",
        sizes: "180x180",
        type: "image/png",
      },
    ],
  },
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
