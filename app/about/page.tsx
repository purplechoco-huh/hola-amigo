import Link from "next/link";
import { ArrowRight, BookOpen, ShieldCheck, Sparkles, FolderArchive } from "lucide-react";
import { SITE_NAME } from "@/config/site";

export default function AboutPage() {
  return (
    <div className="mx-auto max-w-[1000px] px-5 py-10 md:px-8 md:py-14">
      {/* Breadcrumb */}
      <div className="mb-7 flex items-center gap-2 text-[12px] text-[#769099] dark:text-[#88a4ad]">
        <Link href="/" className="hover:text-[#145b76] dark:hover:text-[#58c0b5] transition-colors">
          Home
        </Link>
        <span>/</span>
        <span className="text-[#204c5c] dark:text-[#d3e8e5] font-semibold">About</span>
      </div>

      {/* Header */}
      <div className="mb-10">
        <div className="mb-3 font-mono text-[10px] uppercase tracking-[.18em] text-[#398596] dark:text-[#5ab1c0]">
          About the Project
        </div>
        <h1 className="font-display text-[34px] sm:text-[43px] font-extrabold text-[#123c52] dark:text-[#e8f3f2] tracking-tight">
          About {SITE_NAME}
        </h1>
        <p className="mt-3 text-base text-[#64808a] dark:text-[#91abb0] leading-relaxed max-w-2xl">
          An open, structured repository of engineering previous-year question papers and handwritten study notes designed to make exam preparation straightforward and accessible.
        </p>
      </div>

      {/* Content Pillars */}
      <div className="grid gap-4 sm:grid-cols-2 mb-12">
        <div className="rounded-[22px] border border-[#d8e6e3] dark:border-[#223940] bg-[#f9fcfb] dark:bg-[#14262d] p-6 shadow-sm">
          <span className="grid h-10 w-10 place-items-center rounded-xl bg-[#e1f0ec] dark:bg-[#193a38] text-[#33818a] dark:text-[#6ec5b3] mb-4">
            <BookOpen size={19} />
          </span>
          <h2 className="font-display text-lg font-bold text-[#17475a] dark:text-[#e8f3f2]">
            Organised Curriculum
          </h2>
          <p className="mt-2 text-sm text-[#708990] dark:text-[#8ea9af] leading-relaxed">
            Resources are categorized by academic year, branch, and semester. Foundation first-year subjects are searchable in one unified grid, while later years follow a clean department hierarchy.
          </p>
        </div>

        <div className="rounded-[22px] border border-[#d8e6e3] dark:border-[#223940] bg-[#f9fcfb] dark:bg-[#14262d] p-6 shadow-sm">
          <span className="grid h-10 w-10 place-items-center rounded-xl bg-[#e1edf5] dark:bg-[#16333f] text-[#286b82] dark:text-[#6ec5d2] mb-4">
            <ShieldCheck size={19} />
          </span>
          <h2 className="font-display text-lg font-bold text-[#17475a] dark:text-[#e8f3f2]">
            Moderated Submissions
          </h2>
          <p className="mt-2 text-sm text-[#708990] dark:text-[#8ea9af] leading-relaxed">
            Every file contributed passes through a moderation queue to verify syllabus relevance, format integrity, and clarity before becoming publicly available.
          </p>
        </div>

        <div className="rounded-[22px] border border-[#d8e6e3] dark:border-[#223940] bg-[#f9fcfb] dark:bg-[#14262d] p-6 shadow-sm">
          <span className="grid h-10 w-10 place-items-center rounded-xl bg-[#e7f2ed] dark:bg-[#183933] text-[#2e7465] dark:text-[#7ed9c9] mb-4">
            <FolderArchive size={19} />
          </span>
          <h2 className="font-display text-lg font-bold text-[#17475a] dark:text-[#e8f3f2]">
            Zero Barriers
          </h2>
          <p className="mt-2 text-sm text-[#708990] dark:text-[#8ea9af] leading-relaxed">
            All question papers and study notes are free to preview and download without requiring any student account creation or sign-in.
          </p>
        </div>

        <div className="rounded-[22px] border border-[#d8e6e3] dark:border-[#223940] bg-[#f9fcfb] dark:bg-[#14262d] p-6 shadow-sm">
          <span className="grid h-10 w-10 place-items-center rounded-xl bg-[#edf1f5] dark:bg-[#202e3b] text-[#3d5e7d] dark:text-[#9bc2e8] mb-4">
            <Sparkles size={19} />
          </span>
          <h2 className="font-display text-lg font-bold text-[#17475a] dark:text-[#e8f3f2]">
            Fast & Mobile-First
          </h2>
          <p className="mt-2 text-sm text-[#708990] dark:text-[#8ea9af] leading-relaxed">
            Engineered with a responsive, lightweight interface featuring dark mode support, instantaneous search, and direct file streaming.
          </p>
        </div>
      </div>

      {/* Contribute CTA */}
      <div className="rounded-[24px] border border-[#d6e7e4] dark:border-[#20363e] bg-[#eaf4f2] dark:bg-[#13272e] p-7 sm:p-9 flex flex-col sm:flex-row items-center justify-between gap-6">
        <div>
          <h3 className="font-display text-xl font-extrabold text-[#123c52] dark:text-[#e8f3f2]">
            Support your fellow students
          </h3>
          <p className="mt-1 text-sm text-[#68858c] dark:text-[#91abb0] max-w-lg">
            Have past test papers, in-sem questions, or high-yield revision notes? Add them to the library.
          </p>
        </div>
        <Link
          href="/submit"
          className="inline-flex items-center gap-2 px-6 py-3 rounded-full bg-[#145b76] hover:bg-[#0d4d67] dark:bg-[#207c8c] dark:hover:bg-[#2892a4] text-white text-xs font-bold transition-colors shrink-0 shadow-sm"
        >
          Submit a Paper
          <ArrowRight size={14} />
        </Link>
      </div>
    </div>
  );
}
