import type { Metadata } from "next";
import { Geist, Geist_Mono } from "next/font/google";
import "./globals.css";
import { Toaster } from "@/components/ui/toaster";
import { AppProviders } from "@/lib/session";

const geistSans = Geist({
  variable: "--font-geist-sans",
  subsets: ["latin"],
});

const geistMono = Geist_Mono({
  variable: "--font-geist-mono",
  subsets: ["latin"],
});

export const metadata: Metadata = {
  title: "AcademiaConnect AI – Intelligent Academia–Industry Collaboration Platform",
  description: "AI-powered platform connecting universities, students, industries and placement cells with six AI modules: skill mapping, recommendations, candidate matching, demand prediction, resume analysis and skill gap analysis.",
  keywords: ["AcademiaConnect", "AI", "Next.js", "TypeScript", "Prisma", "Career", "Skill Mapping", "Recommendations"],
  authors: [{ name: "AcademiaConnect AI" }],
  icons: {
    icon: "https://z-cdn.chatglm.cn/z-ai/static/logo.svg",
  },
};

export default function RootLayout({
  children,
}: Readonly<{
  children: React.ReactNode;
}>) {
  return (
    <html lang="en" suppressHydrationWarning>
      <body
        className={`${geistSans.variable} ${geistMono.variable} antialiased bg-background text-foreground`}
      >
        <AppProviders>{children}</AppProviders>
        <Toaster />
      </body>
    </html>
  );
}
