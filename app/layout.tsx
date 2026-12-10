
import type { Metadata } from "next";
import "./globals.css";
import LanguageProvider from "./language-provider";

export const metadata: Metadata = {
  title: "Ramadan Heroes",
  description: "A joyful Ramadan journey for the whole family.",
};

export default function RootLayout({
  children,
}: {
  children: React.ReactNode;
}) {
  return (
    <html lang="en" dir="ltr" suppressHydrationWarning>
      <body>
        <LanguageProvider>{children}</LanguageProvider>
      </body>
    </html>
  );
}
