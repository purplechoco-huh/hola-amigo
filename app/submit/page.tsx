"use client";

import { useState, useEffect, useRef, type ChangeEvent, type DragEvent, type FormEvent } from "react";
import Link from "next/link";
import {
  UploadCloud,
  FileCheck,
  AlertCircle,
  X,
  FileText,
  Image,
  Loader2,
  CheckCircle2,
  ArrowRight,
  ShieldAlert,
} from "lucide-react";
import { MAX_FILE_SIZE, ALLOWED_MIME_TYPES } from "@/lib/validation";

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
}

interface Subject {
  id: string;
  name: string;
  abbreviation: string;
  year_id?: string | null;
  department_id?: string | null;
  semester?: number | null;
}

interface SelectedFile {
  file: File;
  id: string;
  progress: number;
  error?: string;
}

export default function SubmitPage() {
  const [departments, setDepartments] = useState<Department[]>([]);
  const [years, setYears] = useState<Year[]>([]);
  const [allSubjects, setAllSubjects] = useState<Subject[]>([]);
  const [loadingCatalog, setLoadingCatalog] = useState(true);

  // Cascading Dropdown States
  // 'first_year' | 'SY' | 'TY' | 'Final Year'
  const [yearCode, setYearCode] = useState<string>("first_year");
  const [departmentId, setDepartmentId] = useState<string>("");
  const [semester, setSemester] = useState<string>("1");
  const [subjectId, setSubjectId] = useState<string>("");

  // Metadata Fields
  const [examCategory, setExamCategory] = useState<"UT1" | "SA">("UT1");
  const [academicYear, setAcademicYear] = useState<string>("2024-25");
  const [title, setTitle] = useState<string>("");
  const [contactEmail, setContactEmail] = useState<string>("");

  // Honeypot Field (must stay empty; hidden from legitimate users)
  const [honeypot, setHoneypot] = useState<string>("");

  // File Upload State
  const [selectedFiles, setSelectedFiles] = useState<SelectedFile[]>([]);
  const [isDragging, setIsDragging] = useState(false);
  const fileInputRef = useRef<HTMLInputElement>(null);

  // Status
  const [submitting, setSubmitting] = useState(false);
  const [errorMessage, setErrorMessage] = useState("");
  const [success, setSuccess] = useState(false);

  // Load Catalog for Cascading Dropdowns
  useEffect(() => {
    fetch("/api/catalog")
      .then((res) => res.json())
      .then((data) => {
        setDepartments(data.departments || []);
        setYears(data.years || []);
        const combined = [
          ...(data.first_year_subjects || []),
          ...(data.second_year_subjects || []),
        ];
        setAllSubjects(combined);
        setLoadingCatalog(false);
      })
      .catch(() => setLoadingCatalog(false));
  }, []);

  // Compute Available Subjects based on Cascade
  const availableSubjects = allSubjects.filter((s) => {
    if (yearCode === "first_year") {
      // First year has year_id == null
      return !s.year_id;
    }
    // Second year onwards
    const yearObj = years.find((y) => y.code === yearCode);
    if (!yearObj) return false;
    if (s.year_id !== yearObj.id) return false;
    if (departmentId && s.department_id !== departmentId) return false;
    if (semester && s.semester !== Number(semester)) return false;
    return true;
  });

  // Handle Drag & Drop
  const handleDragOver = (e: DragEvent<HTMLDivElement>) => {
    e.preventDefault();
    setIsDragging(true);
  };

  const handleDragLeave = (e: DragEvent<HTMLDivElement>) => {
    e.preventDefault();
    setIsDragging(false);
  };

  const handleDrop = (e: DragEvent<HTMLDivElement>) => {
    e.preventDefault();
    setIsDragging(false);
    if (e.dataTransfer.files && e.dataTransfer.files.length > 0) {
      addFiles(Array.from(e.dataTransfer.files));
    }
  };

  const handleFileInput = (e: ChangeEvent<HTMLInputElement>) => {
    if (e.target.files && e.target.files.length > 0) {
      addFiles(Array.from(e.target.files));
    }
  };

  const addFiles = (filesToAdd: File[]) => {
    const valid: SelectedFile[] = [];
    for (const f of filesToAdd) {
      if (!ALLOWED_MIME_TYPES.includes(f.type as any)) {
        setErrorMessage(`"${f.name}" is not a supported format (PDF, JPG, PNG only).`);
        continue;
      }
      if (f.size > MAX_FILE_SIZE) {
        setErrorMessage(`"${f.name}" exceeds the 20 MB size limit.`);
        continue;
      }
      valid.push({
        file: f,
        id: Math.random().toString(36).substring(2, 9),
        progress: 0,
      });
    }

    if (valid.length > 0) {
      setSelectedFiles((prev) => [...prev, ...valid]);
      setErrorMessage("");
    }
  };

  const removeFile = (id: string) => {
    setSelectedFiles((prev) => prev.filter((f) => f.id !== id));
  };

  // Submit Handler
  const handleSubmit = async (e: FormEvent) => {
    e.preventDefault();
    setErrorMessage("");

    if (!subjectId) {
      setErrorMessage("Please select a subject.");
      return;
    }

    if (selectedFiles.length === 0) {
      setErrorMessage("Please choose at least one question paper file to upload.");
      return;
    }

    setSubmitting(true);

    try {
      // Process each file
      for (const item of selectedFiles) {
        // 1. Get signed upload URL to private submissions bucket
        const urlRes = await fetch("/api/submissions/upload-url", {
          method: "POST",
          headers: { "Content-Type": "application/json" },
          body: JSON.stringify({
            file_name: item.file.name,
            content_type: item.file.type,
            size_bytes: item.file.size,
          }),
        });

        const urlData = await urlRes.json();
        if (!urlRes.ok || !urlData.signed_url) {
          throw new Error(urlData.error || "Could not prepare upload slot.");
        }

        // 2. Direct browser upload to Supabase private storage signed URL
        const uploadRes = await fetch(urlData.signed_url, {
          method: "PUT",
          headers: { "Content-Type": item.file.type },
          body: item.file,
        });

        if (!uploadRes.ok) {
          throw new Error("Direct upload failed. Please check your internet connection.");
        }

        // 3. Register submission record on server
        const subRes = await fetch("/api/submissions", {
          method: "POST",
          headers: { "Content-Type": "application/json" },
          body: JSON.stringify({
            subject_id: subjectId,
            academic_year: academicYear,
            exam_category: examCategory,
            title: title.trim() || null,
            contact_email: contactEmail.trim() || null,
            file_path: urlData.path,
            file_name: item.file.name,
            content_type: item.file.type,
            size_bytes: item.file.size,
            honeypot: honeypot, // Anti-bot honeypot check
          }),
        });

        const subData = await subRes.json();
        if (!subRes.ok) {
          throw new Error(subData.error || "Failed to submit paper for review.");
        }
      }

      setSuccess(true);
      setSelectedFiles([]);
    } catch (err: any) {
      console.error("Submission failed:", err);
      setErrorMessage(err.message || "Failed to submit. Please try again.");
    } finally {
      setSubmitting(false);
    }
  };

  return (
    <div className="max-w-3xl mx-auto px-5 py-10 sm:px-6 lg:px-8">
      {/* Breadcrumb */}
      <div className="mb-7 flex items-center gap-2 text-[12px] text-[#769099] dark:text-[#88a4ad]">
        <Link href="/" className="hover:text-[#145b76] dark:hover:text-[#58c0b5] transition-colors">
          Home
        </Link>
        <span>/</span>
        <span className="text-[#204c5c] dark:text-[#d3e8e5] font-semibold">Share a paper</span>
      </div>

      {success ? (
        <div className="rounded-[28px] border border-[#c4e1d6] dark:border-[#20453d] bg-[#e8f5ef] dark:bg-[#122b26] p-8 sm:p-12 text-center shadow-lg animate-in fade-in">
          <div className="w-14 h-14 rounded-full bg-[#cdebe0] dark:bg-[#183b35] text-[#337d6c] dark:text-[#74d2bf] flex items-center justify-center mx-auto mb-5">
            <CheckCircle2 size={32} />
          </div>
          <span className="font-mono text-[10px] uppercase tracking-[.18em] text-[#528d7c] dark:text-[#7bbcb0]">
            Submission Received
          </span>
          <h1 className="mt-2 font-display text-2xl sm:text-3xl font-extrabold text-[#174d55] dark:text-[#e8f3f2]">
            Thanks for sharing.
          </h1>
          <p className="mt-3 text-sm text-[#5f7f7c] dark:text-[#8ea9af] max-w-md mx-auto leading-relaxed">
            Your paper is in the review queue. Once it’s checked, it can help someone else prepare.
          </p>
          <div className="mt-8 flex justify-center gap-4">
            <button
              onClick={() => {
                setSuccess(false);
                setTitle("");
              }}
              className="px-5 py-2.5 rounded-full border border-[#cadfd9] dark:border-[#2a4d46] text-xs font-bold text-[#3d676f] dark:text-[#a0dbd3] hover:bg-[#dbeee7] dark:hover:bg-[#193a34] transition-colors"
            >
              Submit Another
            </button>
            <Link
              href="/"
              className="inline-flex items-center gap-2 px-6 py-2.5 rounded-full bg-[#145b76] hover:bg-[#0d4d67] dark:bg-[#207c8c] dark:hover:bg-[#2892a4] text-white text-xs font-bold transition-colors"
            >
              Back to the library
              <ArrowRight size={14} />
            </Link>
          </div>
        </div>
      ) : (
        <div>
          <div className="mb-8">
            <div className="font-mono text-[10px] uppercase tracking-[.18em] text-[#398596] dark:text-[#5ab1c0]">
              Give a little back
            </div>
            <h1 className="mt-2 font-display text-[32px] sm:text-[40px] font-extrabold text-[#123c52] dark:text-[#e8f3f2] tracking-tight">
              Share a paper
            </h1>
            <p className="mt-2 text-sm text-[#64808a] dark:text-[#91abb0] leading-relaxed">
              Add a past paper to the library. Every submission is reviewed before it becomes available.
            </p>
          </div>

          <form onSubmit={handleSubmit} className="rounded-[24px] border border-[#d4e4e1] dark:border-[#223940] bg-[#fbfefd] dark:bg-[#14262d] p-6 sm:p-8 shadow-sm space-y-6">
            {/* Honeypot field (hidden from view, trap for bots) */}
            <div className="hidden" aria-hidden="true">
              <label htmlFor="website_url">Do not fill this</label>
              <input
                id="website_url"
                name="website_url"
                type="text"
                tabIndex={-1}
                autoComplete="off"
                value={honeypot}
                onChange={(e) => setHoneypot(e.target.value)}
              />
            </div>

            {/* CASCADING DROPDOWNS */}
            <div className="space-y-4">
              <h2 className="text-xs font-bold uppercase tracking-wider text-neutral-500">
                1. Subject Selection
              </h2>

              <div className="grid gap-4 sm:grid-cols-2">
                {/* Year Dropdown */}
                <div>
                  <label className="block text-xs font-semibold text-neutral-700 dark:text-neutral-300 mb-1.5">
                    Year *
                  </label>
                  <select
                    value={yearCode}
                    onChange={(e) => {
                      setYearCode(e.target.value);
                      setSubjectId("");
                    }}
                    className="w-full h-11 rounded-xl border border-neutral-300 dark:border-neutral-700 bg-white dark:bg-neutral-900 px-3 text-sm text-neutral-900 dark:text-neutral-100 outline-none focus:ring-2 focus:ring-teal-500"
                    required
                  >
                    <option value="first_year">First Year (All Branches)</option>
                    <option value="SY">Second Year (SY)</option>
                    <option value="TY">Third Year (TY)</option>
                    <option value="Final Year">Final Year</option>
                  </select>
                </div>

                {/* Subject Dropdown for First Year */}
                {yearCode === "first_year" && (
                  <div>
                    <label className="block text-xs font-semibold text-neutral-700 dark:text-neutral-300 mb-1.5">
                      Subject *
                    </label>
                    <select
                      value={subjectId}
                      onChange={(e) => setSubjectId(e.target.value)}
                      className="w-full h-11 rounded-xl border border-neutral-300 dark:border-neutral-700 bg-white dark:bg-neutral-900 px-3 text-sm text-neutral-900 dark:text-neutral-100 outline-none focus:ring-2 focus:ring-teal-500"
                      required
                    >
                      <option value="">Select First Year Subject</option>
                      {availableSubjects.map((s) => (
                        <option key={s.id} value={s.id}>
                          {s.name} ({s.abbreviation})
                        </option>
                      ))}
                    </select>
                  </div>
                )}
              </div>

              {/* Department and Semester (Visible for Second Year Onwards ONLY) */}
              {yearCode !== "first_year" && (
                <div className="grid gap-4 sm:grid-cols-3">
                  <div>
                    <label className="block text-xs font-semibold text-neutral-700 dark:text-neutral-300 mb-1.5">
                      Department *
                    </label>
                    <select
                      value={departmentId}
                      onChange={(e) => {
                        setDepartmentId(e.target.value);
                        setSubjectId("");
                      }}
                      className="w-full h-11 rounded-xl border border-neutral-300 dark:border-neutral-700 bg-white dark:bg-neutral-900 px-3 text-sm text-neutral-900 dark:text-neutral-100 outline-none focus:ring-2 focus:ring-teal-500"
                      required
                    >
                      <option value="">Select Department</option>
                      {departments.map((d) => (
                        <option key={d.id} value={d.id}>
                          {d.name} {!d.live ? "(Coming Soon)" : ""}
                        </option>
                      ))}
                    </select>
                  </div>

                  <div>
                    <label className="block text-xs font-semibold text-neutral-700 dark:text-neutral-300 mb-1.5">
                      Semester *
                    </label>
                    <select
                      value={semester}
                      onChange={(e) => {
                        setSemester(e.target.value);
                        setSubjectId("");
                      }}
                      className="w-full h-11 rounded-xl border border-neutral-300 dark:border-neutral-700 bg-white dark:bg-neutral-900 px-3 text-sm text-neutral-900 dark:text-neutral-100 outline-none focus:ring-2 focus:ring-teal-500"
                      required
                    >
                      <option value="1">Semester 1</option>
                      <option value="2">Semester 2</option>
                    </select>
                  </div>

                  <div>
                    <label className="block text-xs font-semibold text-neutral-700 dark:text-neutral-300 mb-1.5">
                      Subject *
                    </label>
                    <select
                      value={subjectId}
                      onChange={(e) => setSubjectId(e.target.value)}
                      className="w-full h-11 rounded-xl border border-neutral-300 dark:border-neutral-700 bg-white dark:bg-neutral-900 px-3 text-sm text-neutral-900 dark:text-neutral-100 outline-none focus:ring-2 focus:ring-teal-500"
                      required
                    >
                      <option value="">Select Subject</option>
                      {availableSubjects.map((s) => (
                        <option key={s.id} value={s.id}>
                          {s.name} ({s.abbreviation})
                        </option>
                      ))}
                    </select>
                  </div>
                </div>
              )}
            </div>

            {/* PAPER DETAILS */}
            <div className="space-y-4 pt-4 border-t border-neutral-100 dark:border-neutral-800">
              <h2 className="text-xs font-bold uppercase tracking-wider text-neutral-500">
                2. Paper Details
              </h2>

              <div className="grid gap-4 sm:grid-cols-2">
                <div>
                  <label className="block text-xs font-semibold text-neutral-700 dark:text-neutral-300 mb-1.5">
                    Exam Type *
                  </label>
                  <select
                    value={examCategory}
                    onChange={(e) => setExamCategory(e.target.value as "UT1" | "SA")}
                    className="w-full h-11 rounded-xl border border-neutral-300 dark:border-neutral-700 bg-white dark:bg-neutral-900 px-3 text-sm text-neutral-900 dark:text-neutral-100 outline-none focus:ring-2 focus:ring-teal-500"
                    required
                  >
                    <option value="UT1">Unit Test 1 (UT1)</option>
                    <option value="SA">Summative Assessment (SA)</option>
                  </select>
                </div>

                <div>
                  <label className="block text-xs font-semibold text-neutral-700 dark:text-neutral-300 mb-1.5">
                    Academic Year *
                  </label>
                  <input
                    type="text"
                    pattern="[0-9]{4}-[0-9]{2}"
                    placeholder="2024-25"
                    value={academicYear}
                    onChange={(e) => setAcademicYear(e.target.value)}
                    className="w-full h-11 rounded-xl border border-neutral-300 dark:border-neutral-700 bg-white dark:bg-neutral-900 px-3 text-sm text-neutral-900 dark:text-neutral-100 outline-none focus:ring-2 focus:ring-teal-500"
                    required
                  />
                  <span className="text-[11px] text-neutral-500 mt-1 block">Format: YYYY-YY (e.g. 2024-25)</span>
                </div>
              </div>

              <div>
                <label className="block text-xs font-semibold text-neutral-700 dark:text-neutral-300 mb-1.5">
                  Paper Title (Optional)
                </label>
                <input
                  type="text"
                  maxLength={180}
                  placeholder="e.g. In-sem Examination Question Paper with Solutions"
                  value={title}
                  onChange={(e) => setTitle(e.target.value)}
                  className="w-full h-11 rounded-xl border border-neutral-300 dark:border-neutral-700 bg-white dark:bg-neutral-900 px-3 text-sm text-neutral-900 dark:text-neutral-100 outline-none focus:ring-2 focus:ring-teal-500"
                />
              </div>

              <div>
                <label className="block text-xs font-semibold text-neutral-700 dark:text-neutral-300 mb-1.5">
                  Contact Email (Optional - visible to admin only)
                </label>
                <input
                  type="email"
                  placeholder="student@example.com"
                  value={contactEmail}
                  onChange={(e) => setContactEmail(e.target.value)}
                  className="w-full h-11 rounded-xl border border-neutral-300 dark:border-neutral-700 bg-white dark:bg-neutral-900 px-3 text-sm text-neutral-900 dark:text-neutral-100 outline-none focus:ring-2 focus:ring-teal-500"
                />
                <span className="text-[11px] text-neutral-500 mt-1 block">
                  Only used by administrators if clarification is needed regarding the paper. Never published.
                </span>
              </div>
            </div>

            {/* MULTI-FILE DRAG & DROP ZONE */}
            <div className="space-y-4 pt-4 border-t border-neutral-100 dark:border-neutral-800">
              <h2 className="text-xs font-bold uppercase tracking-wider text-neutral-500">
                3. Upload Files
              </h2>

              <div
                onDragOver={handleDragOver}
                onDragLeave={handleDragLeave}
                onDrop={handleDrop}
                onClick={() => fileInputRef.current?.click()}
                className={`flex flex-col items-center justify-center p-8 rounded-2xl border-2 border-dashed cursor-pointer transition-colors ${
                  isDragging
                    ? "border-teal-500 bg-teal-50/50 dark:bg-teal-950/20"
                    : "border-neutral-300 dark:border-neutral-700 hover:border-neutral-400 bg-neutral-50/50 dark:bg-neutral-900/50"
                }`}
              >
                <input
                  ref={fileInputRef}
                  type="file"
                  multiple
                  accept=".pdf,.jpg,.jpeg,.png,application/pdf,image/jpeg,image/png"
                  onChange={handleFileInput}
                  className="hidden"
                />
                <UploadCloud size={32} className="text-neutral-400 mb-3" />
                <p className="text-sm font-semibold text-neutral-800 dark:text-neutral-200 text-center">
                  Click to browse or drag and drop files here
                </p>
                <p className="text-xs text-neutral-500 mt-1 text-center">
                  Supported: PDF, JPG, PNG &bull; Up to 20 MB each
                </p>
              </div>

              {/* Selected Files List */}
              {selectedFiles.length > 0 && (
                <div className="space-y-2 mt-4">
                  {selectedFiles.map((item) => (
                    <div
                      key={item.id}
                      className="flex items-center justify-between p-3 rounded-xl border border-neutral-200 dark:border-neutral-800 bg-neutral-50 dark:bg-neutral-900/80 text-xs"
                    >
                      <div className="flex items-center gap-2.5 truncate pr-3">
                        {item.file.type.startsWith("image/") ? (
                          <Image size={18} className="text-teal-600 shrink-0" />
                        ) : (
                          <FileText size={18} className="text-teal-600 shrink-0" />
                        )}
                        <span className="font-medium text-neutral-800 dark:text-neutral-200 truncate">
                          {item.file.name}
                        </span>
                        <span className="text-neutral-400 shrink-0">
                          ({(item.file.size / 1024 / 1024).toFixed(1)} MB)
                        </span>
                      </div>
                      <button
                        type="button"
                        onClick={() => removeFile(item.id)}
                        className="p-1 rounded-lg hover:bg-neutral-200 dark:hover:bg-neutral-800 text-neutral-400 hover:text-neutral-600 dark:hover:text-neutral-200"
                      >
                        <X size={15} />
                      </button>
                    </div>
                  ))}
                </div>
              )}
            </div>

            {errorMessage && (
              <div className="p-4 rounded-xl border border-red-200 dark:border-red-900 bg-red-50 dark:bg-red-950/40 text-red-700 dark:text-red-300 text-xs flex items-center gap-2">
                <AlertCircle size={16} className="shrink-0" />
                <span>{errorMessage}</span>
              </div>
            )}

            <div className="pt-4 border-t border-[#e2ece9] dark:border-[#223940] flex items-center justify-between">
              <span className="text-xs text-[#718f94] dark:text-[#8ba7ad]">
                Direct secure upload &bull; No login required
              </span>
              <button
                type="submit"
                disabled={submitting}
                className="inline-flex items-center justify-center gap-2 px-6 py-3 rounded-full bg-[#145b76] hover:bg-[#0d4d67] dark:bg-[#207c8c] dark:hover:bg-[#2892a4] disabled:opacity-50 text-white text-xs font-bold transition-colors shadow-sm"
              >
                {submitting ? (
                  <>
                    <Loader2 size={16} className="animate-spin" />
                    Uploading...
                  </>
                ) : (
                  <>
                    <FileCheck size={16} />
                    Submit for Review
                  </>
                )}
              </button>
            </div>
          </form>
        </div>
      )}
    </div>
  );
}
