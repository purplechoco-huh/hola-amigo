"use client";

import { useState, useEffect } from "react";
import Link from "next/link";
import { Building2, ArrowRight, BookOpen, CircleHelp, FileCheck } from "lucide-react";

interface Department {
  id: string;
  name: string;
  slug: string;
  live: boolean;
}

interface Year {
  id: string;
  code: string;
  name: string;
  sort_order: number;
}

interface Subject {
  id: string;
  name: string;
  abbreviation: string;
  year_id: string;
  department_id: string;
  semester: number;
  branch_tag?: string;
  is_practical: boolean;
  group_name?: string;
  file_count?: number;
  paper_count?: number;
  notes_count?: number;
}

const TONES = ["#e1edf5", "#e1f1ec", "#e8eaf5", "#e7f2f3", "#f0eee4", "#e6f0e5"];

export default function SecondYearPage() {
  const [departments, setDepartments] = useState<Department[]>([]);
  const [years, setYears] = useState<Year[]>([]);
  const [subjects, setSubjects] = useState<Subject[]>([]);
  const [loading, setLoading] = useState(true);

  // Stepper state
  const [selectedYear, setSelectedYear] = useState<string>("SY");
  const [selectedDeptSlug, setSelectedDeptSlug] = useState<string>("computer-engineering");
  const [selectedSemester, setSelectedSemester] = useState<number>(1);
  const [onlyWithContent, setOnlyWithContent] = useState(false);

  useEffect(() => {
    fetch("/api/catalog", { cache: "no-store" })
      .then((res) => res.json())
      .then((data) => {
        setDepartments(data.departments || []);
        setYears(data.years || []);
        setSubjects(data.second_year_subjects || []);
        setLoading(false);
      })
      .catch(() => setLoading(false));
  }, []);

  const activeDept = departments.find((d) => d.slug === selectedDeptSlug);
  const activeYearObj = years.find((y) => y.code === selectedYear);

  let currentSubjects = subjects.filter(
    (s) =>
      s.department_id === activeDept?.id &&
      s.year_id === activeYearObj?.id &&
      s.semester === selectedSemester
  );

  const totalWithContent = currentSubjects.filter((s) => (s.file_count || 0) > 0).length;

  if (onlyWithContent) {
    currentSubjects = currentSubjects.filter((s) => (s.file_count || 0) > 0);
  }

  return (
    <div className="mx-auto max-w-[1080px] px-5 py-10 md:px-8 md:py-14">
      {/* Breadcrumb */}
      <div className="mb-7 flex items-center gap-2 text-[12px] text-[#769099] dark:text-[#88a4ad]">
        <Link href="/" className="hover:text-[#145b76] dark:hover:text-[#58c0b5] transition-colors">
          Home
        </Link>
        <span>/</span>
        <span className="text-[#204c5c] dark:text-[#d3e8e5] font-semibold">Second Year Onwards</span>
      </div>

      {/* Intro Header */}
      <div className="mb-8 flex flex-col md:flex-row md:items-end justify-between gap-4">
        <div>
          <div className="mb-3 font-mono text-[10px] uppercase tracking-[.18em] text-[#398596] dark:text-[#5ab1c0]">
            Specialise · Year 02+
          </div>
          <h1 className="font-display text-[34px] font-extrabold leading-[1.08] tracking-[-.055em] text-[#123c52] dark:text-[#e8f3f2] sm:text-[43px]">
            Choose your direction
          </h1>
          <p className="mt-3 max-w-[620px] text-[14px] leading-6 text-[#64808a] dark:text-[#91abb0]">
            Pick a department and semester to browse branch-specific resources.
          </p>
        </div>

        {/* Content-only toggle */}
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

      {loading ? (
        <div className="space-y-4">
          <div className="h-16 rounded-[20px] bg-[#e6f1ee] dark:bg-[#172c33] animate-pulse" />
          <div className="h-44 rounded-[20px] bg-[#e6f1ee] dark:bg-[#172c33] animate-pulse" />
        </div>
      ) : (
        <div className="space-y-10">
          {/* STEP 1: Year selection pills */}
          <div>
            <div className="font-mono text-[10px] uppercase tracking-[.18em] text-[#4d7e8b] dark:text-[#7bb0bd] mb-3">
              Step 1: Academic Year
            </div>
            <div className="flex flex-wrap gap-2">
              {years.map((y) => {
                const isSelected = selectedYear === y.code;
                return (
                  <button
                    key={y.id}
                    onClick={() => setSelectedYear(y.code)}
                    className={`rounded-full px-5 py-2.5 text-[12px] font-bold transition ${
                      isSelected
                        ? "bg-[#145b76] dark:bg-[#207c8c] text-white shadow-sm"
                        : "border border-[#cfe0de] dark:border-[#263e46] bg-[#f8fcfb] dark:bg-[#14262d] text-[#5c7b83] dark:text-[#8ca5ab] hover:bg-[#e5f1ef] dark:hover:bg-[#1b343e]"
                    }`}
                  >
                    {y.name} ({y.code})
                  </button>
                );
              })}
            </div>
          </div>

          {/* STEP 2: Departments */}
          <div>
            <div className="font-mono text-[10px] uppercase tracking-[.18em] text-[#4d7e8b] dark:text-[#7bb0bd] mb-3">
              Step 2: Department
            </div>
            <div className="grid gap-3 sm:grid-cols-2">
              {departments.map((dept) => {
                const isSelected = selectedDeptSlug === dept.slug;
                const isLive = dept.live;

                if (!isLive) {
                  return (
                    <div
                      key={dept.id}
                      className="flex min-h-[140px] flex-col justify-between rounded-[22px] border border-[#d8e4e2] dark:border-[#20363d] bg-[#edf3f2] dark:bg-[#122329] p-6 opacity-75"
                    >
                      <div className="flex items-center justify-between">
                        <span className="grid h-10 w-10 place-items-center rounded-[14px] bg-[#dfe9e7] dark:bg-[#172c33] text-[#708b8c] dark:text-[#7ba1a8]">
                          <Building2 size={18} />
                        </span>
                        <span className="rounded-full bg-[#e4e9e7] dark:bg-[#19323a] px-3 py-1 text-[10px] font-bold text-[#7e9694] dark:text-[#7ea7a5]">
                          Coming Soon
                        </span>
                      </div>
                      <div>
                        <h3 className="font-display text-[18px] font-bold tracking-[-.04em] text-[#47666b] dark:text-[#91abb0]">
                          {dept.name}
                        </h3>
                        <p className="mt-1 text-xs text-[#819899] dark:text-[#6a878e]">
                          This department’s library is still taking shape.
                        </p>
                      </div>
                    </div>
                  );
                }

                return (
                  <button
                    key={dept.id}
                    onClick={() => setSelectedDeptSlug(dept.slug)}
                    className={`flex min-h-[140px] flex-col justify-between rounded-[22px] border p-6 text-left transition hover:-translate-y-0.5 ${
                      isSelected
                        ? "border-[#145b76] dark:border-[#40b1c4] bg-[#f4faf9] dark:bg-[#162e36] ring-2 ring-[#145b76]/20 shadow-md"
                        : "border-[#c5ded9] dark:border-[#233f48] bg-[#f9fcfb] dark:bg-[#14262d] hover:border-[#a8d0ca]"
                    }`}
                  >
                    <div className="flex items-center justify-between w-full">
                      <span className="grid h-10 w-10 place-items-center rounded-[14px] bg-[#dcefeb] dark:bg-[#193d39] text-[#2b7380] dark:text-[#69cbb8]">
                        <Building2 size={18} />
                      </span>
                      <span className="rounded-full bg-[#e0f1e9] dark:bg-[#173830] px-3 py-1 text-[10px] font-bold text-[#3d7b6a] dark:text-[#76d4be]">
                        Available now
                      </span>
                    </div>
                    <div className="mt-4">
                      <h3 className="font-display text-[19px] font-extrabold tracking-[-.04em] text-[#17475a] dark:text-[#e8f3f2]">
                        {dept.name}
                      </h3>
                      <p className="mt-1 text-xs text-[#708990] dark:text-[#8ba7ad]">
                        Second year through final year
                      </p>
                    </div>
                  </button>
                );
              })}
            </div>
          </div>

          {/* STEP 3: Semester */}
          <div>
            <div className="font-mono text-[10px] uppercase tracking-[.18em] text-[#4d7e8b] dark:text-[#7bb0bd] mb-3">
              Step 3: Semester
            </div>
            <div className="flex gap-2">
              {[1, 2].map((sem) => (
                <button
                  key={sem}
                  onClick={() => setSelectedSemester(sem)}
                  className={`rounded-full px-5 py-2 text-[11px] font-bold transition ${
                    selectedSemester === sem
                      ? "bg-[#145b76] dark:bg-[#207c8c] text-white shadow-sm"
                      : "border border-[#d2e1df] dark:border-[#263e46] bg-[#f8fcfb] dark:bg-[#14262d] text-[#628089] dark:text-[#8ba7ad] hover:bg-[#eaf5f2]"
                  }`}
                >
                  Semester {sem}
                </button>
              ))}
            </div>
          </div>

          {/* STEP 4: Subjects Grid */}
          <div className="border-t border-[#d8e6e3] dark:border-[#1e363e] pt-8">
            <div className="flex items-center justify-between mb-5">
              <h3 className="font-display text-[22px] font-extrabold tracking-[-.04em] text-[#163f51] dark:text-[#e8f3f2]">
                {activeDept?.name} · {selectedYear} Semester {selectedSemester}
              </h3>
              <span className="font-mono text-[10px] uppercase tracking-wider text-[#589391] dark:text-[#7ebcb9]">
                {currentSubjects.length} subjects
              </span>
            </div>

            {currentSubjects.length === 0 ? (
              <div className="rounded-[22px] border border-dashed border-[#bcd7d2] dark:border-[#26444b] bg-[#f4faf8] dark:bg-[#122329] px-6 py-12 text-center">
                <span className="mx-auto grid h-12 w-12 place-items-center rounded-2xl bg-[#dcefeb] dark:bg-[#193a40] text-[#39838a] dark:text-[#6ec5b3]">
                  <BookOpen size={22} />
                </span>
                <h4 className="mt-4 font-display text-lg font-bold text-[#214e5d] dark:text-[#e8f3f2]">
                  {onlyWithContent ? "No subjects with uploaded papers" : "Subjects will be added soon"}
                </h4>
                <p className="mx-auto mt-2 max-w-[380px] text-sm leading-6 text-[#718c91] dark:text-[#8faab0]">
                  {onlyWithContent
                    ? "None of the subjects in this semester currently have uploaded resources. Try turning off the filter to see all subjects."
                    : "There aren’t any subjects listed for this term yet. Check back as the library grows."}
                </p>
                {onlyWithContent && (
                  <button
                    onClick={() => setOnlyWithContent(false)}
                    className="mt-4 font-bold text-sm text-[#145b76] dark:text-[#58c0b5] hover:underline"
                  >
                    Show all subjects
                  </button>
                )}
              </div>
            ) : (
              <div className="grid gap-3 sm:grid-cols-2 lg:grid-cols-3">
                {currentSubjects.map((subject, index) => {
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
                          {/* Content badge */}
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

                          {subject.is_practical && (
                            <span className="rounded-full bg-[#e7f2ed] dark:bg-[#1a3835] text-[#2f6f63] dark:text-[#7fd4c5] px-2 py-0.5 text-[10px] font-semibold">
                              Practical
                            </span>
                          )}
                          {subject.group_name && (
                            <span className="rounded-full bg-[#f3efe3] dark:bg-[#342e1f] text-[#695c37] dark:text-[#e3d19f] px-2 py-0.5 text-[10px] font-semibold">
                              {subject.group_name}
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
          </div>

          {/* Bottom helper callout */}
          <div className="flex gap-3 rounded-2xl bg-[#e4f0ef] dark:bg-[#13272e] p-5 text-sm leading-6 text-[#5d7e82] dark:text-[#8ea9af]">
            <CircleHelp size={18} className="mt-1 shrink-0 text-[#39838a] dark:text-[#6ec5b3]" />
            First-year resources live in one shared library. Choose{" "}
            <Link href="/first-year" className="font-bold text-[#17627b] dark:text-[#58c0b5] ml-1 hover:underline">
              First Year
            </Link>{" "}
            if you’re looking for foundation subjects.
          </div>
        </div>
      )}
    </div>
  );
}
