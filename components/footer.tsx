import Link from "next/link";
import { SITE_NAME } from "@/config/site";

export function Footer() {
  return (
    <footer className="mt-20 border-t border-[#d5e5e4] dark:border-[#223840] bg-[#e8f3f1] dark:bg-[#122228] transition-colors">
      <div className="mx-auto flex max-w-[1240px] flex-col gap-4 px-5 py-8 text-[12px] text-[#5f7b83] dark:text-[#8ca3a8] sm:flex-row sm:items-center sm:justify-between md:px-8">
        <span className="font-display font-bold text-[#315d6c] dark:text-[#a8dad0] text-[13px]">
          {SITE_NAME}
        </span>
        <nav className="flex items-center gap-6 font-semibold text-[#486e7a] dark:text-[#8bb2b8]">
          <Link href="/" className="hover:text-[#145b76] dark:hover:text-[#58c0b5] transition-colors">
            Home
          </Link>
          <Link href="/submit" className="hover:text-[#145b76] dark:hover:text-[#58c0b5] transition-colors">
            Submit a Paper
          </Link>
          <Link href="/about" className="hover:text-[#145b76] dark:hover:text-[#58c0b5] transition-colors">
            About
          </Link>
        </nav>
        <span className="text-[11px] text-[#718d94] dark:text-[#6a878d]">
          Past papers, notes and the next thing you learn.
        </span>
      </div>
    </footer>
  );
}
