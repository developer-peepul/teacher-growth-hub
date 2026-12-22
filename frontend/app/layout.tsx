import type { Metadata } from "next";
import { Geist, Geist_Mono } from "next/font/google";
import "./globals.css";
import "katex/dist/katex.min.css";
import PreferencesSync from "../components/PreferencesSync";

// Runs before the page is drawn, so dark mode does not flash light first.
const applyPreferences = `try {
  var root = document.documentElement;
  root.classList.toggle("dark", localStorage.getItem("theme") === "dark");
  root.lang = localStorage.getItem("language") === "hi" ? "hi" : "en";
} catch (e) {}`;

const geistSans = Geist({
  variable: "--font-geist-sans",
  subsets: ["latin"],
});

const geistMono = Geist_Mono({
  variable: "--font-geist-mono",
  subsets: ["latin"],
});

export const metadata: Metadata = {
  title: "Gyaan Vriksh",
  description:
    "Learn, apply, explore and grow with your AI-powered teaching companion.",
};

export default function RootLayout({
  children,
}: Readonly<{
  children: React.ReactNode;
}>) {
  return (
    <html
      lang="en"
      suppressHydrationWarning
      className={`${geistSans.variable} ${geistMono.variable} h-full antialiased`}
    >
      <head>
        <script dangerouslySetInnerHTML={{ __html: applyPreferences }} />
      </head>
      <body className="min-h-full flex flex-col">
        <PreferencesSync />
        {children}
      </body>
    </html>
  );
}
