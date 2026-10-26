import Link from "next/link";
import { ArrowRight, BookOpen, Layers3 } from "lucide-react";
import { GlobalSearch } from "@/components/global-search";

export default function HomePage() {
  return (
    <div className="min-h-screen">
      {/* Hero Section */}
      <section className="wave-pattern relative overflow-hidden border-b border-[#d8e6e3] dark:border-[#1d333b]">
        <div className="mx-auto grid max-w-[1240px] gap-10 px-5 pb-16 pt-12 md:grid-cols-[1.12fr_.88fr] md:items-center md:px-8 md:pb-24 md:pt-18">
          {/* Left Column: Heading, Subtext, Search */}
          <div className="page-enter relative z-10">
            <div className="mb-6 inline-flex items-center gap-2 rounded-full border border-[#c7e3dd] dark:border-[#25454d] bg-[#e6f5f1] dark:bg-[#162c33] px-3.5 py-2 text-[11px] font-bold tracking-wide text-[#387981] dark:text-[#6ec5b3]">
              <span className="h-1.5 w-1.5 rounded-full bg-[#56ae9c]" />
              A clearer path through your coursework
            </div>

            <h1 className="font-display max-w-[670px] text-[46px] font-extrabold leading-[.99] tracking-[-.065em] text-[#123c52] dark:text-[#e8f3f2] sm:text-[60px] lg:text-[72px]">
              Good notes.
              <br />
              <span className="text-[#19728a] dark:text-[#41b2c4]">Better next steps.</span>
            </h1>

            <p className="mt-6 max-w-[515px] text-[15px] leading-7 text-[#5e7d87] dark:text-[#90abb2]">
              A growing library of past papers and notes, gathered to make the next study session feel a little more manageable.
            </p>

            <div className="mt-8">
              <GlobalSearch />
            </div>
          </div>

          {/* Right Column: Decorative Teal Feature Card */}
          <div className="relative mx-auto w-full max-w-[470px] page-enter">
            <div className="relative min-h-[320px] overflow-hidden rounded-[32px] bg-[#155b76] dark:bg-[#13495d] p-7 text-[#f2fbf8] shadow-[0_24px_65px_rgba(20,82,104,.2)] sm:min-h-[370px] sm:p-9">
              {/* Concentric Circle Accents */}
              <div className="absolute -right-16 -top-20 h-64 w-64 rounded-full border border-[#6ec5b3]/25" />
              <div className="absolute -right-1 top-1 h-48 w-48 rounded-full border border-[#6ec5b3]/20" />
              <div className="absolute right-12 top-14 h-32 w-32 rounded-full border border-[#6ec5b3]/15" />

              <div className="relative z-10 flex items-center justify-between">
                <span className="font-mono text-[10px] uppercase tracking-[.2em] text-[#a5ded0]">
                  The study loop
                </span>
                <BookOpen size={19} className="text-[#9bd8cd]" />
              </div>

              <div className="relative z-10 mt-12 max-w-[290px]">
                <div className="font-display text-[33px] font-extrabold leading-[1.06] tracking-[-.05em] sm:text-[40px]">
                  Find the pattern.
                  <br />
                  Make it yours.
                </div>
                <p className="mt-4 text-sm leading-6 text-[#c2e4df]">
                  Past questions show the shape of what’s ahead.
                </p>
              </div>

              <div className="relative z-10 mt-8 flex items-center gap-3">
                <span className="grid h-10 w-10 place-items-center rounded-full bg-[#96d7c8] text-[#19566c]">
                  <Layers3 size={18} />
                </span>
                <span className="text-xs leading-5 text-[#d7eeea]">
                  Browse by year, branch
                  <br />
                  and subject
                </span>
              </div>

              {/* Tilted Floating Sticker */}
              <div className="absolute -bottom-4 -right-3 rotate-[-10deg] rounded-[17px] border border-[#c7e9df]/30 bg-[#24758a] px-5 py-4 shadow-xl">
                <div className="font-mono text-[9px] uppercase tracking-[.16em] text-[#a9dfd1]">
                  Study session
                </div>
                <div className="mt-1 font-display text-[17px] font-bold">
                  One paper at a time
                </div>
              </div>
            </div>
          </div>
        </div>
      </section>

      {/* Main Two Year Navigation Cards */}
      <section className="mx-auto max-w-[1240px] px-5 py-14 md:px-8 md:py-20">
        <div className="mb-8 flex items-end justify-between gap-4">
          <div>
            <div className="font-mono text-[10px] uppercase tracking-[.18em] text-[#398596] dark:text-[#58abb8]">
              Start anywhere
            </div>
            <h2 className="mt-2 font-display text-[30px] font-extrabold tracking-[-.05em] text-[#123c52] dark:text-[#e8f3f2]">
              Choose your year
            </h2>
          </div>
          <span className="hidden text-xs text-[#78949a] dark:text-[#7d9ca4] sm:inline">
            — 20 first-year subjects
          </span>
        </div>

        <div className="grid gap-4 md:grid-cols-2">
          {/* Card 1: First Year */}
          <Link
            href="/first-year"
            className="group relative flex min-h-[210px] flex-col justify-between overflow-hidden rounded-[24px] bg-[#d8eee8] dark:bg-[#143534] p-7 transition hover:-translate-y-1 hover:shadow-lg sm:p-9"
          >
            <div className="absolute -right-7 -top-8 h-40 w-40 rounded-full border-[22px] border-[#b7ded6]/60 dark:border-[#225752]/50 transition-transform group-hover:scale-110" />
            <div className="relative flex items-center justify-between">
              <span className="font-mono text-[10px] uppercase tracking-[.18em] text-[#477d7d] dark:text-[#78b7b2]">
                01 / Foundation
              </span>
              <div className="grid h-8 w-8 place-items-center rounded-full bg-[#c2e4dc] dark:bg-[#1c4d48] text-[#2c737b] dark:text-[#a0dbd3] transition-transform group-hover:translate-x-1">
                <ArrowRight size={17} />
              </div>
            </div>
            <div className="relative">
              <h3 className="font-display text-[27px] font-extrabold tracking-[-.05em] text-[#174c5d] dark:text-[#d3ede7]">
                First Year
              </h3>
              <p className="mt-2 max-w-[340px] text-sm leading-6 text-[#54777d] dark:text-[#88b0ab]">
                Shared foundations, ready to explore across every engineering path.
              </p>
            </div>
          </Link>

          {/* Card 2: Second Year Onwards */}
          <Link
            href="/second-year"
            className="group relative flex min-h-[210px] flex-col justify-between overflow-hidden rounded-[24px] bg-[#dceaf3] dark:bg-[#15313d] p-7 transition hover:-translate-y-1 hover:shadow-lg sm:p-9"
          >
            <div className="absolute -right-4 -top-8 h-44 w-44 rounded-full border border-[#94bbcf]/50 dark:border-[#245063]/40" />
            <div className="absolute right-7 top-5 h-32 w-32 rounded-full border border-[#94bbcf]/40 dark:border-[#245063]/30" />
            <div className="relative flex items-center justify-between">
              <span className="font-mono text-[10px] uppercase tracking-[.18em] text-[#507c8a] dark:text-[#85b1bf]">
                02 / Choose a direction
              </span>
              <div className="grid h-8 w-8 place-items-center rounded-full bg-[#c7dce9] dark:bg-[#1d4554] text-[#286b82] dark:text-[#a5d2e2] transition-transform group-hover:translate-x-1">
                <ArrowRight size={17} />
              </div>
            </div>
            <div className="relative">
              <h3 className="font-display text-[27px] font-extrabold tracking-[-.05em] text-[#173f57] dark:text-[#d6e8f0]">
                Second Year Onwards
              </h3>
              <p className="mt-2 max-w-[340px] text-sm leading-6 text-[#567988] dark:text-[#8baab8]">
                Find your department, semester and the subjects that shape your path.
              </p>
            </div>
          </Link>
        </div>
      </section>

      {/* Shared Knowledge Banner */}
      <section className="border-y border-[#d6e7e4] dark:border-[#20363e] bg-[#eaf4f2] dark:bg-[#13272e]">
        <div className="mx-auto grid max-w-[1240px] gap-8 px-5 py-11 md:grid-cols-[.7fr_1.3fr] md:items-center md:px-8">
          <div>
            <div className="font-mono text-[10px] uppercase tracking-[.18em] text-[#398596] dark:text-[#58abb8]">
              Shared knowledge
            </div>
            <h2 className="mt-2 font-display text-[26px] font-extrabold tracking-[-.05em] text-[#123c52] dark:text-[#e8f3f2]">
              A small help, passed along.
            </h2>
          </div>
          <div className="flex flex-col gap-4 sm:flex-row sm:items-center sm:justify-between">
            <p className="max-w-[430px] text-sm leading-6 text-[#68858c] dark:text-[#91abb0]">
              Have a paper or a set of notes that helped you through? Add it to the library for the next person.
            </p>
            <Link
              href="/submit"
              className="inline-flex shrink-0 items-center gap-2 self-start rounded-full bg-[#145b76] hover:bg-[#0d4d67] dark:bg-[#207c8c] dark:hover:bg-[#2892a4] px-5 py-3 text-xs font-bold text-white transition"
            >
              Share a resource <ArrowRight size={15} />
            </Link>
          </div>
        </div>
      </section>
    </div>
  );
}
