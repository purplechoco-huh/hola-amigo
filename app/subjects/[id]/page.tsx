"use client";

import { useState, useEffect, useMemo } from "react";
import Link from "next/link";
import { useParams } from "next/navigation";
import { BookOpen, NotebookPen, FolderOpen, ArrowRight, Loader2, FileText, CheckCircle2 } from "lucide-react";
import { FileCard, type FileItem } from "@/components/file-card";

interface Subject {
  id: string;
  name: string;
  abbreviation: string;
  year_id?: string | null;
  department_id?: string | null;
  semester?: number | null;
  branch_tag?: string | null;
  is_practical: boolean;
  group_name?: string | null;
}

export default function SubjectPage() {
  const params = useParams();
  const subjectId = (params.id as string) || "";

  const [subject, setSubject] = useState<Subject | null>(null);
  const [files, setFiles] = useState<FileItem[]>([]);
  const [loading, setLoading] = useState(true);

  // Tabs: 'all' | 'UT1' | 'SA' | 'notes'
  const [activeTab, setActiveTab] = useState<"all" | "UT1" | "SA" | "notes">("all");
  const [selectedYear, setSelectedYear] = useState<string>("all");
  const [sortOrder, setSortOrder] = useState<"desc" | "asc">("desc");

  useEffect(() => {
    if (!subjectId) return;

    // 1. Fetch Subject Info
    fetch("/api/catalog", { cache: "no-store" })
      .then((r) => r.json())
      .then((catalogData) => {
        const allSubjects = [
          ...(catalogData.first_year_subjects || []),
          ...(catalogData.second_year_subjects || []),
        ];
        const current = allSubjects.find((s: Subject) => s.id === subjectId);
        setSubject(current || null);
      })
      .finally(() => setLoading(false));

    // 2. Fetch Files for Subject (fresh, no cache)
    fetch(`/api/file/list?subject_id=${encodeURIComponent(subjectId)}`, { cache: "no-store" })
      .then((r) => (r.ok ? r.json() : []))
      .then((data: FileItem[]) => {
        setFiles(data);
      })
      .catch(() => setFiles([]));
  }, [subjectId]);

  // Tab counts
  const counts = useMemo(() => {
    let ut1 = 0;
    let sa = 0;
    let notes = 0;
    for (const f of files) {
      if (f.resource_type === "notes") {
        notes++;
      } else if (f.exam_category === "SA") {
        sa++;
      } else {
        // Default / UT1 / FA1 / FA2
        ut1++;
      }
    }
    return { all: files.length, ut1, sa, notes };
  }, [files]);

  const displayedFiles = useMemo(() => {
    let list = files.filter((f) => {
      if (activeTab === "all") return true;
      if (activeTab === "notes") return f.resource_type === "notes";
      if (activeTab === "SA") return f.resource_type === "question_paper" && f.exam_category === "SA";
      // UT1 catches UT1, FA1, FA2 or null exam category for question papers
      return f.resource_type === "question_paper" && f.exam_category !== "SA";
    });

    if (activeTab !== "notes" && selectedYear !== "all") {
      list = list.filter((f) => f.academic_year === selectedYear);
    }

    list.sort((a, b) => {
      const yearA = a.academic_year || "";
      const yearB = b.academic_year || "";
      return sortOrder === "desc"
        ? yearB.localeCompare(yearA)
        : yearA.localeCompare(yearB);
    });

    return list;
  }, [files, activeTab, selectedYear, sortOrder]);

  const availableYears = useMemo(() => {
    const yearsSet = new Set<string>();
    files.forEach((f) => {
      if (f.academic_year) yearsSet.add(f.academic_year);
    });
    return Array.from(yearsSet).sort().reverse();
  }, [files]);

  return (
    <div className="mx-auto max-w-[1000px] px-5 py-10 md:px-8 md:py-14">
      {/* Breadcrumb */}
      <div className="mb-7 flex items-center gap-2 text-[12px] text-[#769099] dark:text-[#88a4ad]">
        <Link href="/" className="hover:text-[#145b76] dark:hover:text-[#58c0b5] transition-colors">
          Home
        </Link>
        <span>/</span>
        {subject?.year_id ? (
          <Link href="/second-year" className="hover:text-[#145b76] dark:hover:text-[#58c0b5] transition-colors">
            Second Year Onwards
          </Link>
        ) : (
          <Link href="/first-year" className="hover:text-[#145b76] dark:hover:text-[#58c0b5] transition-colors">
            First Year
          </Link>
        )}
        <span>/</span>
        <span className="text-[#204c5c] dark:text-[#d3e8e5] font-semibold truncate">
          {subject?.name || "Subject"}
        </span>
      </div>

      {loading ? (
        <div className="space-y-4">
          <div className="h-20 rounded-[20px] bg-[#e6f1ee] dark:bg-[#172c33] animate-pulse" />
          <div className="h-44 rounded-[20px] bg-[#e6f1ee] dark:bg-[#172c33] animate-pulse" />
        </div>
      ) : (
        <>
          {/* Header */}
          <div className="mb-8 flex flex-col md:flex-row md:items-end justify-between gap-4">
            <div>
              <div className="mb-3 font-mono text-[10px] uppercase tracking-[.18em] text-[#398596] dark:text-[#5ab1c0]">
                {subject?.abbreviation || "SUBJECT LIBRARY"}
              </div>
              <h1 className="font-display text-[34px] font-extrabold leading-[1.08] tracking-[-.055em] text-[#123c52] dark:text-[#e8f3f2] sm:text-[43px]">
                {subject?.name || "Subject Resources"}
              </h1>
              <p className="mt-3 max-w-[620px] text-[14px] leading-6 text-[#64808a] dark:text-[#91abb0]">
                Past question papers and study notes in one place. Choose a collection to find what you need.
              </p>
            </div>

            {files.length > 0 && (
              <span className="inline-flex items-center gap-1.5 px-3 py-1.5 rounded-full bg-[#d7f1e7] dark:bg-[#153e34] text-[#1b6a5b] dark:text-[#78decd] text-xs font-bold w-fit">
                <CheckCircle2 size={14} />
                {files.length} {files.length === 1 ? "resource available" : "resources available"}
              </span>
            )}
          </div>

          {/* Collection Tabs with Live Badges */}
          <div className="mb-7 flex items-center gap-2 sm:gap-4 border-b border-[#d3e4e0] dark:border-[#223940] overflow-x-auto no-scrollbar">
            <button
              onClick={() => {
                setActiveTab("all");
                setSelectedYear("all");
              }}
              className={`relative pb-3 text-[13px] font-bold whitespace-nowrap transition flex items-center gap-1.5 ${
                activeTab === "all"
                  ? "text-[#145b76] dark:text-[#58c0b5]"
                  : "text-[#7c969a] dark:text-[#8ba5ab] hover:text-[#145b76]"
              }`}
            >
              All Materials
              <span className="px-1.5 py-0.5 rounded-full text-[10px] bg-[#e3f0ec] dark:bg-[#1a3835] text-[#2c6e61] dark:text-[#78d7c6]">
                {counts.all}
              </span>
              {activeTab === "all" && (
                <span className="absolute inset-x-0 bottom-[-1px] h-[2.5px] rounded-full bg-[#145b76] dark:bg-[#58c0b5]" />
              )}
            </button>

            <button
              onClick={() => {
                setActiveTab("UT1");
                setSelectedYear("all");
              }}
              className={`relative pb-3 text-[13px] font-bold whitespace-nowrap transition flex items-center gap-1.5 ${
                activeTab === "UT1"
                  ? "text-[#145b76] dark:text-[#58c0b5]"
                  : "text-[#7c969a] dark:text-[#8ba5ab] hover:text-[#145b76]"
              }`}
            >
              Unit Test (UT1 / FA)
              <span className="px-1.5 py-0.5 rounded-full text-[10px] bg-[#e3f0ec] dark:bg-[#1a3835] text-[#2c6e61] dark:text-[#78d7c6]">
                {counts.ut1}
              </span>
              {activeTab === "UT1" && (
                <span className="absolute inset-x-0 bottom-[-1px] h-[2.5px] rounded-full bg-[#145b76] dark:bg-[#58c0b5]" />
              )}
            </button>

            <button
              onClick={() => {
                setActiveTab("SA");
                setSelectedYear("all");
              }}
              className={`relative pb-3 text-[13px] font-bold whitespace-nowrap transition flex items-center gap-1.5 ${
                activeTab === "SA"
                  ? "text-[#145b76] dark:text-[#58c0b5]"
                  : "text-[#7c969a] dark:text-[#8ba5ab] hover:text-[#145b76]"
              }`}
            >
              Summative Assessment (SA)
              <span className="px-1.5 py-0.5 rounded-full text-[10px] bg-[#e3f0ec] dark:bg-[#1a3835] text-[#2c6e61] dark:text-[#78d7c6]">
                {counts.sa}
              </span>
              {activeTab === "SA" && (
                <span className="absolute inset-x-0 bottom-[-1px] h-[2.5px] rounded-full bg-[#145b76] dark:bg-[#58c0b5]" />
              )}
            </button>

            <button
              onClick={() => setActiveTab("notes")}
              className={`relative pb-3 text-[13px] font-bold whitespace-nowrap transition flex items-center gap-1.5 ${
                activeTab === "notes"
                  ? "text-[#145b76] dark:text-[#58c0b5]"
                  : "text-[#7c969a] dark:text-[#8ba5ab] hover:text-[#145b76]"
              }`}
            >
              <NotebookPen size={15} />
              Notes
              <span className="px-1.5 py-0.5 rounded-full text-[10px] bg-[#e3f0ec] dark:bg-[#1a3835] text-[#2c6e61] dark:text-[#78d7c6]">
                {counts.notes}
              </span>
              {activeTab === "notes" && (
                <span className="absolute inset-x-0 bottom-[-1px] h-[2.5px] rounded-full bg-[#145b76] dark:bg-[#58c0b5]" />
              )}
            </button>
          </div>

          {/* Sub-filters for Question Papers */}
          {activeTab !== "notes" && availableYears.length > 0 && (
            <div className="mb-6 flex flex-wrap items-center justify-between gap-3 text-xs">
              <div className="flex items-center gap-2">
                <span className="text-[#64808a] dark:text-[#8ba5ab] font-medium">Academic Year:</span>
                <div className="flex gap-1.5">
                  <button
                    onClick={() => setSelectedYear("all")}
                    className={`rounded-full px-3 py-1 font-bold transition ${
                      selectedYear === "all"
                        ? "bg-[#145b76] dark:bg-[#207c8c] text-white"
                        : "border border-[#cfe0de] dark:border-[#263e46] text-[#5c7b83] dark:text-[#8ca5ab]"
                    }`}
                  >
                    All
                  </button>
                  {availableYears.map((yr) => (
                    <button
                      key={yr}
                      onClick={() => setSelectedYear(yr)}
                      className={`rounded-full px-3 py-1 font-bold transition ${
                        selectedYear === yr
                          ? "bg-[#145b76] dark:bg-[#207c8c] text-white"
                          : "border border-[#cfe0de] dark:border-[#263e46] text-[#5c7b83] dark:text-[#8ca5ab]"
                      }`}
                    >
                      {yr}
                    </button>
                  ))}
                </div>
              </div>

              <button
                onClick={() => setSortOrder(sortOrder === "desc" ? "asc" : "desc")}
                className="text-[11px] font-semibold text-[#5a7f88] dark:text-[#7bb0bd] hover:underline"
              >
                Sort: {sortOrder === "desc" ? "Newest First" : "Oldest First"}
              </button>
            </div>
          )}

          {/* Files List */}
          {displayedFiles.length === 0 ? (
            <div className="rounded-[22px] border border-dashed border-[#bcd7d2] dark:border-[#26444b] bg-[#f4faf8] dark:bg-[#122329] px-6 py-12 text-center">
              <span className="mx-auto grid h-12 w-12 place-items-center rounded-2xl bg-[#dcefeb] dark:bg-[#193a40] text-[#39838a] dark:text-[#6ec5b3]">
                <FolderOpen size={22} />
              </span>
              <h3 className="mt-4 font-display text-lg font-bold text-[#214e5d] dark:text-[#e8f3f2]">
                No files in this view
              </h3>
              <p className="mx-auto mt-2 max-w-[380px] text-sm leading-6 text-[#718c91] dark:text-[#8faab0]">
                {counts.all > 0
                  ? `There are ${counts.all} resources in other tabs. Click "All Materials" above to see everything.`
                  : "There aren’t any resources published in this subject yet."}
              </p>
              {counts.all > 0 ? (
                <button
                  onClick={() => setActiveTab("all")}
                  className="mt-5 inline-flex items-center gap-1.5 font-bold text-sm text-[#145b76] dark:text-[#58c0b5] hover:underline"
                >
                  View All {counts.all} Materials <ArrowRight size={14} />
                </button>
              ) : (
                <Link
                  href="/submit"
                  className="mt-5 inline-flex items-center gap-1.5 font-bold text-sm text-[#145b76] dark:text-[#58c0b5] hover:underline"
                >
                  Contribute a paper <ArrowRight size={14} />
                </Link>
              )}
            </div>
          ) : (
            <div className="space-y-3">
              {displayedFiles.map((file) => (
                <FileCard key={file.id} file={file} />
              ))}
            </div>
          )}
        </>
      )}
    </div>
  );
}
