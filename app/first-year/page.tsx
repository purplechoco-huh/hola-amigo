"use client";

import { useState, useEffect } from "react";
import Link from "next/link";
import { Search, ArrowRight, BookMarked, CheckCircle2, FileCheck } from "lucide-react";

interface Subject {
  id: string;
  name: string;
  abbreviation: string;
  branch_tag?: string | null;
  is_practical: boolean;
  group_name?: string | null;
  file_count?: number;
  paper_count?: number;
  notes_count?: number;
}

const FILTER_CHIPS = ["All", "Common", "Computer/IT", "Civil", "Mechanical", "E&TC"] as const;
const TONES = ["#e1f1ec", "#e1edf5", "#e8eaf5", "#e7f2f3", "#f0eee4", "#e6f0e5"];

function normalizeBranchTag(tag: string | null | undefined): string {
  if (!tag) return "Common";
  const t = tag.toLowerCase();
  if (t.includes("computer") || t.includes("it")) return "Computer/IT";
  if (t.includes("civil")) return "Civil";
  if (t.includes("mechanical")) return "Mechanical";
  if (t.includes("e&tc") || t.includes("electronics") || t.includes("entc")) return "E&TC";
  return tag;
}

export default function FirstYearPage() {
  const [subjects, setSubjects] = useState<Subject[]>([]);
  const [loading, setLoading] = useState(true);
  const [activeChip, setActiveChip] = useState<string>("All");
  const [search, setSearch] = useState("");
  const [onlyWithContent, setOnlyWithContent] = useState(false);

  useEffect(() => {
    fetch("/api/catalog", { cache: "no-store" })
      .then((res) => res.json())
      .then((data) => {
        const list = (data.first_year_subjects || []).filter(
          (s: Subject) => !s.name.toLowerCase().includes("disaster") && s.abbreviation !== "DM"
        );
        setSubjects(list);
        setLoading(false);
      })
      .catch(() => setLoading(false));
  }, []);

  const totalWithContent = subjects.filter((s) => (s.file_count || 0) > 0).length;

  const filtered = subjects.filter((s) => {
    // 1. Content-only filter
    if (onlyWithContent && (s.file_count || 0) === 0) {
      return false;
    }

    // 2. Branch chip filtering
    const branchCategory = normalizeBranchTag(s.branch_tag);
    if (activeChip !== "All") {
      if (activeChip === "Common") {
        if (branchCategory !== "Common") return false;
      } else {
        if (branchCategory !== activeChip) return false;
      }
    }

    // 3. Search query
    if (search.trim()) {
      const term = search.toLowerCase();
      const matchName = s.name.toLowerCase().includes(term);
      const matchAbbr = s.abbreviation.toLowerCase().includes(term);
      const matchBranch = (s.branch_tag || "").toLowerCase().includes(term);
      if (!matchName && !matchAbbr && !matchBranch) return false;
    }
    return true;
  });

  return (
    <div className="mx-auto max-w-[1120px] px-5 py-10 md:px-8 md:py-14">
      {/* Breadcrumb */}
      <div className="mb-7 flex items-center gap-2 text-[12px] text-[#769099] dark:text-[#88a4ad]">
        <Link href="/" className="hover:text-[#145b76] dark:hover:text-[#58c0b5] transition-colors">
          Home
        </Link>
        <span>/</span>
        <span className="text-[#204c5c] dark:text-[#d3e8e5] font-semibold">First Year</span>
      </div>

      {/* Intro Header */}
      <div className="mb-8 flex flex-col justify-between gap-5 sm:flex-row sm:items-end">
        <div>
          <div className="mb-3 font-mono text-[10px] uppercase tracking-[.18em] text-[#398596] dark:text-[#5ab1c0]">
            Foundation · Year 01
          </div>
          <h1 className="font-display text-[34px] font-extrabold leading-[1.08] tracking-[-.055em] text-[#123c52] dark:text-[#e8f3f2] sm:text-[43px]">
            First Year subjects
          </h1>
          <p className="mt-3 max-w-[620px] text-[14px] leading-6 text-[#64808a] dark:text-[#91abb0]">
            The shared building blocks. Find your subject and pick up where your learning begins.
          </p>
        </div>

        {/* Quick filter toggle: Show only subjects with uploaded papers */}
        <button
          onClick={() => setOnlyWithContent(!onlyWithContent)}
          className={`inline-flex items-center gap-2 px-4 py-2.5 rounded-full text-xs font-bold transition shadow-sm w-fit shrink-0 ${
            onlyWithContent
              ? "bg-[#145b76] dark:bg-[#207c8c] text-white"
              : "border border-[#cfe0de] dark:border-[#263e46] bg-[#f8fcfb] dark:bg-[#14262d] text-[#426b75] dark:text-[#8ba7ad] hover:bg-[#eaf5f2]"
          }`}
        >
          <FileCheck size={16} className={onlyWithContent ? "text-[#7ee2d1]" : "text-[#426b75]"} />
          Only With Uploaded Papers ({totalWithContent})
        </button>
      </div>

      {/* Filter and Search Bar */}
      <div className="mb-6 flex flex-col gap-4 md:flex-row md:items-center md:justify-between">
        <div className="flex gap-2 overflow-x-auto pb-1 no-scrollbar">
          {FILTER_CHIPS.map((chip) => {
            const isActive = activeChip === chip;
            return (
              <button
                key={chip}
                onClick={() => setActiveChip(chip)}
                className={`whitespace-nowrap rounded-full px-4 py-2.5 text-[11px] font-bold transition ${
                  isActive
                    ? "bg-[#145b76] dark:bg-[#207c8c] text-white shadow-sm"
                    : "border border-[#cfe0de] dark:border-[#263e46] bg-[#f8fcfb] dark:bg-[#14262d] text-[#5c7b83] dark:text-[#8ca5ab] hover:bg-[#e5f1ef] dark:hover:bg-[#1b343e]"
                }`}
              >
                {chip}
              </button>
            );
          })}
        </div>

        <div className="relative w-full md:max-w-[270px]">
          <Search className="absolute left-3.5 top-3 text-[#6b9299] dark:text-[#789ca4]" size={17} />
          <input
            type="text"
            value={search}
            onChange={(e) => setSearch(e.target.value)}
            placeholder="Filter subjects…"
            className="h-11 w-full rounded-[13px] border border-[#cfe0de] dark:border-[#263e46] bg-[#f9fcfb] dark:bg-[#14262d] pl-10 pr-4 text-sm text-[#123c52] dark:text-[#e8f3f2] placeholder:text-[#91a9ae] dark:placeholder:text-[#6a878e] outline-none focus:border-[#48959d]"
          />
        </div>
      </div>

      {/* Grid of Subject Cards */}
      {loading ? (
        <div className="grid gap-3 sm:grid-cols-2 lg:grid-cols-3">
          {Array.from({ length: 6 }).map((_, i) => (
            <div key={i} className="h-[132px] rounded-[19px] bg-[#e6f1ee] dark:bg-[#172c33] animate-pulse" />
          ))}
        </div>
      ) : filtered.length === 0 ? (
        <div className="rounded-[22px] border border-dashed border-[#bcd7d2] dark:border-[#26444b] bg-[#f4faf8] dark:bg-[#122329] px-6 py-12 text-center">
          <span className="mx-auto grid h-12 w-12 place-items-center rounded-2xl bg-[#dcefeb] dark:bg-[#193a40] text-[#39838a] dark:text-[#6ec5b3]">
            <BookMarked size={22} />
          </span>
          <h3 className="mt-4 font-display text-lg font-bold text-[#214e5d] dark:text-[#e8f3f2]">No subjects found</h3>
          <p className="mx-auto mt-2 max-w-[380px] text-sm leading-6 text-[#718c91] dark:text-[#8faab0]">
            {onlyWithContent
              ? "None of the subjects in this branch currently have uploaded materials. Try turning off the 'Only With Uploaded Papers' filter."
              : "Try another filter or a shorter search term."}
          </p>
          {(search || activeChip !== "All" || onlyWithContent) && (
            <button
              onClick={() => {
                setSearch("");
                setActiveChip("All");
                setOnlyWithContent(false);
              }}
              className="mt-4 font-bold text-[#14627b] dark:text-[#58c0b5] text-sm hover:underline"
            >
              Reset all filters
            </button>
          )}
        </div>
      ) : (
        <div className="grid gap-3 sm:grid-cols-2 lg:grid-cols-3">
          {filtered.map((subject, index) => {
            const hasFiles = (subject.file_count || 0) > 0;
            return (
              <Link
                key={subject.id}
                href={`/subjects/${subject.id}`}
                className="group flex min-h-[136px] items-start gap-4 rounded-[19px] border border-[#d8e6e3] dark:border-[#223940] bg-[#f9fcfb] dark:bg-[#14262d] p-5 transition hover:-translate-y-0.5 hover:border-[#a8d0ca] dark:hover:border-[#38626c] hover:shadow-[0_14px_32px_rgba(34,96,103,.08)]"
              >
                <span
                  className="grid h-11 w-11 shrink-0 place-items-center rounded-[14px] text-[11px] font-bold text-[#245f6b] dark:text-[#89d6c7]"
                  style={{
                    background: TONES[index % TONES.length],
                  }}
                >
                  {subject.abbreviation.slice(0, 4)}
                </span>
                <span className="min-w-0 flex-1">
                  <b className="block font-display text-[15px] leading-5 tracking-[-.025em] text-[#214c5b] dark:text-[#e8f3f2]">
                    {subject.name}
                  </b>

                  <div className="mt-2 flex flex-wrap items-center gap-1.5">
                    {/* Live Content Count Badge */}
                    {hasFiles ? (
                      <span className="inline-flex items-center gap-1 rounded-full bg-[#d7f1e7] dark:bg-[#153e34] text-[#1b6a5b] dark:text-[#78decd] px-2.5 py-0.5 text-[10px] font-bold">
                        <span className="w-1.5 h-1.5 rounded-full bg-[#279883] animate-pulse" />
                        {subject.file_count} {subject.file_count === 1 ? "file" : "files"}
                      </span>
                    ) : (
                      <span className="text-[10px] text-[#93a7ad] dark:text-[#6a848c] px-1">
                        0 files
                      </span>
                    )}

                    {subject.branch_tag && (
                      <span className="rounded-full bg-[#edf3f5] dark:bg-[#183440] text-[#2c5f70] dark:text-[#7bbdd0] px-2 py-0.5 text-[10px] font-semibold">
                        {normalizeBranchTag(subject.branch_tag)}
                      </span>
                    )}
                    {subject.is_practical && (
                      <span className="rounded-full bg-[#e7f2ed] dark:bg-[#1a3835] text-[#2f6f63] dark:text-[#7fd4c5] px-2 py-0.5 text-[10px] font-semibold">
                        Practical
                      </span>
                    )}
                  </div>
                </span>
                <ArrowRight
                  size={16}
                  className="mt-1 text-[#85a7a8] dark:text-[#5a8189] transition-transform group-hover:translate-x-1"
                />
              </Link>
            );
          })}
        </div>
      )}

      {/* Bottom helper banner */}
      <div className="mt-10 rounded-[20px] border border-[#d3e4e0] dark:border-[#203940] bg-[#e9f4f1] dark:bg-[#13272e] p-5 sm:flex sm:items-center sm:justify-between">
        <p className="text-sm text-[#56767c] dark:text-[#8ea9af]">
          <b className="text-[#215867] dark:text-[#c4e4df]">Looking for specific papers?</b> Use the “Only With Uploaded Papers” filter above to see ready subjects.
        </p>
        <span className="mt-2 block font-mono text-[10px] uppercase tracking-wider text-[#589391] dark:text-[#7bb7b5] sm:mt-0">
          {filtered.length} subjects shown
        </span>
      </div>
    </div>
  );
}
