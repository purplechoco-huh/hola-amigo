"use client";

import Link from "next/link";
import { SITE_NAME } from "@/config/site";
import { useTheme } from "@/components/theme-provider";
import { Moon, Sun } from "lucide-react";

export function Header() {
  const { theme, toggleTheme } = useTheme();

  return (
    <header className="sticky top-0 z-40 border-b border-[#d4e4e3] dark:border-[#223840] bg-[rgba(241,249,248,.93)] dark:bg-[rgba(15,28,33,.93)] backdrop-blur-xl transition-colors">
      <div className="mx-auto flex h-[72px] max-w-[1240px] items-center justify-between px-5 md:px-8">
        <Link
          href="/"
          className="font-display text-[16px] font-extrabold tracking-[-.045em] text-[#123c52] dark:text-[#e8f3f2] hover:opacity-85 transition-opacity"
        >
          {SITE_NAME}
        </Link>
        <button
          type="button"
          onClick={toggleTheme}
          aria-label={theme === "dark" ? "Switch to light mode" : "Switch to dark mode"}
          className="grid h-10 w-10 place-items-center rounded-full border border-[#bcd5d2] dark:border-[#2a4650] bg-[#f8fcfb] dark:bg-[#16272e] text-[#1d6173] dark:text-[#6ec5b3] shadow-sm transition hover:-translate-y-0.5"
        >
          {theme === "dark" ? <Sun size={17} /> : <Moon size={17} />}
        </button>
      </div>
    </header>
  );
}
