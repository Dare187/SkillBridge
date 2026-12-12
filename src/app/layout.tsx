import type { Metadata } from "next";
import { Italiana, Jost } from "next/font/google";
import { SiteHeader } from "@/components/layout/site-header";
import { SiteFooter } from "@/components/layout/site-footer";
import "./globals.css";

// Thin, high-contrast display face for headlines (used at large sizes only).
const display = Italiana({
  variable: "--font-display-serif",
  subsets: ["latin"],
  weight: "400",
});

// Clean geometric sans for body text, labels and UI.
const body = Jost({
  variable: "--font-body",
  subsets: ["latin"],
});

export const metadata: Metadata = {
  title: {
    default: "SkillBridge: discover the skills you already have",
    template: "%s · SkillBridge",
  },
  description:
    "SkillBridge helps you find skills beyond your qualifications, understand how you like to work, and build a practical 90-day plan toward a career that fits.",
};

export default function RootLayout({ children }: LayoutProps<"/">) {
  return (
    <html lang="en" className={`${display.variable} ${body.variable} h-full antialiased`}>
      <body className="flex min-h-full flex-col font-sans">
        <SiteHeader />
        <main className="flex-1">{children}</main>
        <SiteFooter />
      </body>
    </html>
  );
}
