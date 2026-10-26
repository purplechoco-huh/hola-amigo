"use client";

import { useState, useEffect, useRef } from "react";
import { useRouter } from "next/navigation";
import Link from "next/link";
import {
  LayoutDashboard,
  Upload,
  Inbox,
  FolderKanban,
  Settings,
  LogOut,
  FileText,
  Clock,
  Download,
  BookOpen,
  Building2,
  Check,
  X,
  Trash2,
  Edit2,
  Eye,
  Plus,
  Loader2,
  AlertCircle,
  CheckCheck,
} from "lucide-react";
import { createClient } from "@/lib/supabase/client";
import { PreviewModal } from "@/components/preview-modal";

interface Overview {
  resource_count: number;
  pending_submissions: number;
  total_downloads: number;
  subject_count: number;
  live_departments: number;
  email: string;
}

interface BulkFileItem {
  id: string;
  file: File;
  subject_id: string;
  resource_type: "question_paper" | "notes";
  exam_category: "UT1" | "SA";
  academic_year: string;
  title: string;
  unit: string;
  uploadedPath?: string;
  status: "idle" | "uploading" | "done" | "error";
  errorMsg?: string;
}

export default function AdminPage() {
  const router = useRouter();
  const [activeTab, setActiveTab] = useState<"overview" | "upload" | "review" | "library" | "structure">("overview");
  const [token, setToken] = useState<string>("");
  const [overview, setOverview] = useState<Overview | null>(null);
  const [loading, setLoading] = useState(true);

  // Shared Catalog for selects
  const [subjects, setSubjects] = useState<any[]>([]);
  const [departments, setDepartments] = useState<any[]>([]);
  const [years, setYears] = useState<any[]>([]);

  // 1. Authenticate & fetch overview
  useEffect(() => {
    const supabase = createClient();
    supabase.auth.getSession().then(({ data: { session } }) => {
      if (!session) {
        router.push("/admin/login");
        return;
      }

      setToken(session.access_token);
      fetchOverview(session.access_token);
      fetchCatalog();
    });
  }, [router]);

  const fetchOverview = async (accessToken: string) => {
    try {
      const res = await fetch("/api/admin/overview", {
        headers: { Authorization: `Bearer ${accessToken}` },
      });
      if (res.status === 401 || res.status === 403) {
        router.push("/admin/login");
        return;
      }
      const data = await res.json();
      setOverview(data);
    } catch (e) {
      console.error(e);
    } finally {
      setLoading(false);
    }
  };

  const fetchCatalog = async () => {
    try {
      const res = await fetch("/api/catalog");
      const data = await res.json();
      setDepartments(data.departments || []);
      setYears(data.years || []);
      const combined = [
        ...(data.first_year_subjects || []),
        ...(data.second_year_subjects || []),
      ];
      setSubjects(combined);
    } catch (e) {
      console.error(e);
    }
  };

  const handleSignOut = async () => {
    const supabase = createClient();
    await supabase.auth.signOut();
    document.cookie = "sb-access-token=; path=/; max-age=0";
    router.push("/admin/login");
  };

  if (loading) {
    return (
      <div className="min-h-screen flex items-center justify-center">
        <Loader2 size={32} className="animate-spin text-teal-600" />
      </div>
    );
  }

  return (
    <div className="max-w-7xl mx-auto px-4 py-8 sm:px-6 lg:px-8">
      {/* Top Header */}
      <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4 pb-6 border-b border-neutral-200 dark:border-neutral-800">
        <div>
          <span className="text-xs font-bold uppercase tracking-wider text-teal-600 dark:text-teal-400">
            Control Panel
          </span>
          <h1 className="text-2xl font-extrabold text-neutral-900 dark:text-neutral-100">
            Library Administration
          </h1>
          <p className="text-xs text-neutral-500 mt-1">Signed in as {overview?.email}</p>
        </div>
        <button
          onClick={handleSignOut}
          className="inline-flex items-center gap-1.5 px-4 py-2 rounded-xl border border-neutral-300 dark:border-neutral-700 hover:bg-neutral-100 dark:hover:bg-neutral-800 text-xs font-semibold text-neutral-700 dark:text-neutral-300 transition-colors w-fit"
        >
          <LogOut size={14} />
          Sign Out
        </button>
      </div>

      {/* Tabs Navigation */}
      <div className="flex gap-2 border-b border-neutral-200 dark:border-neutral-800 my-6 overflow-x-auto no-scrollbar">
        {[
          { id: "overview", label: "Dashboard", icon: LayoutDashboard },
          { id: "upload", label: "Direct Bulk Upload", icon: Upload },
          { id: "review", label: "Review Queue", icon: Inbox, badge: overview?.pending_submissions },
          { id: "library", label: "Library Management", icon: FolderKanban },
          { id: "structure", label: "Structure & Departments", icon: Settings },
        ].map((tab) => {
          const Icon = tab.icon;
          const isActive = activeTab === tab.id;
          return (
            <button
              key={tab.id}
              onClick={() => setActiveTab(tab.id as any)}
              className={`inline-flex items-center gap-2 pb-3 px-3 text-xs font-bold border-b-2 whitespace-nowrap transition-all ${
                isActive
                  ? "border-teal-600 text-teal-600 dark:text-teal-400"
                  : "border-transparent text-neutral-500 hover:text-neutral-800 dark:hover:text-neutral-200"
              }`}
            >
              <Icon size={16} />
              {tab.label}
              {tab.badge !== undefined && tab.badge > 0 && (
                <span className="ml-1 px-1.5 py-0.5 rounded-full bg-amber-500 text-white text-[10px] font-bold">
                  {tab.badge}
                </span>
              )}
            </button>
          );
        })}
      </div>

      {/* Tab Panels */}
      {activeTab === "overview" && <DashboardOverview overview={overview} />}
      {activeTab === "upload" && (
        <DirectBulkUpload
          token={token}
          subjects={subjects}
          onSuccess={() => {
            fetchOverview(token);
            setActiveTab("library");
          }}
        />
      )}
      {activeTab === "review" && (
        <ReviewQueue
          token={token}
          onCountChange={() => fetchOverview(token)}
        />
      )}
      {activeTab === "library" && (
        <LibraryManagement
          token={token}
          subjects={subjects}
          onRefresh={() => fetchOverview(token)}
        />
      )}
      {activeTab === "structure" && (
        <StructureManagement
          token={token}
          departments={departments}
          years={years}
          subjects={subjects}
          onRefresh={() => {
            fetchCatalog();
            fetchOverview(token);
          }}
        />
      )}
    </div>
  );
}

// -------------------------------------------------------------
// 1. Dashboard Overview Component
// -------------------------------------------------------------
function DashboardOverview({ overview }: { overview: Overview | null }) {
  const cards = [
    { label: "Published Files", value: overview?.resource_count || 0, icon: FileText, color: "text-teal-600" },
    { label: "Pending Submissions", value: overview?.pending_submissions || 0, icon: Clock, color: "text-amber-500" },
    { label: "Total Downloads", value: overview?.total_downloads || 0, icon: Download, color: "text-sky-600" },
    { label: "Total Subjects", value: overview?.subject_count || 0, icon: BookOpen, color: "text-purple-600" },
    { label: "Live Departments", value: overview?.live_departments || 0, icon: Building2, color: "text-emerald-600" },
  ];

  return (
    <div className="space-y-6">
      <div className="grid gap-4 sm:grid-cols-2 lg:grid-cols-3 xl:grid-cols-5">
        {cards.map((card) => {
          const Icon = card.icon;
          return (
            <div
              key={card.label}
              className="p-5 rounded-2xl border border-neutral-200 dark:border-neutral-800 bg-white dark:bg-neutral-900 shadow-sm"
            >
              <div className="flex items-center justify-between">
                <span className="text-xs font-semibold text-neutral-500">{card.label}</span>
                <Icon size={18} className={card.color} />
              </div>
              <p className="mt-4 text-3xl font-extrabold text-neutral-900 dark:text-neutral-100">
                {card.value}
              </p>
            </div>
          );
        })}
      </div>

      <div className="rounded-2xl border border-neutral-200 dark:border-neutral-800 bg-white dark:bg-neutral-900 p-6 shadow-sm">
        <h2 className="text-base font-bold text-neutral-900 dark:text-neutral-100 mb-2">
          Administrator Guidelines
        </h2>
        <ul className="text-xs text-neutral-600 dark:text-neutral-400 space-y-2 list-disc pl-5">
          <li><strong>Zero Institution Names:</strong> Maintain complete neutral naming across subjects and file descriptions.</li>
          <li><strong>Direct Signed Uploads:</strong> Files bypass serverless functions and stream directly into private buckets.</li>
          <li><strong>Strict Review:</strong> Confirm submitted papers contain clear question text, correct exam tags, and valid academic years before approving.</li>
        </ul>
      </div>
    </div>
  );
}

// -------------------------------------------------------------
// 2. Direct Bulk Upload Component (with Apply to All)
// -------------------------------------------------------------
function DirectBulkUpload({
  token,
  subjects,
  onSuccess,
}: {
  token: string;
  subjects: any[];
  onSuccess: () => void;
}) {
  const [items, setItems] = useState<BulkFileItem[]>([]);
  const [publishing, setPublishing] = useState(false);
  const [errorMsg, setErrorMsg] = useState("");
  const fileInputRef = useRef<HTMLInputElement>(null);

  // "Apply to all" batch fields
  const [batchSubject, setBatchSubject] = useState("");
  const [batchType, setBatchType] = useState<"question_paper" | "notes">("question_paper");
  const [batchExam, setBatchExam] = useState<"UT1" | "SA">("UT1");
  const [batchYear, setBatchYear] = useState("2024-25");

  const handleFilesChosen = (e: React.ChangeEvent<HTMLInputElement>) => {
    if (!e.target.files) return;
    const added = Array.from(e.target.files).map((f) => ({
      id: Math.random().toString(36).substring(2, 9),
      file: f,
      subject_id: batchSubject || (subjects[0]?.id || ""),
      resource_type: batchType,
      exam_category: batchExam,
      academic_year: batchYear,
      title: f.name.replace(/\.[^/.]+$/, "").replace(/[-_]/g, " "),
      unit: "",
      status: "idle" as const,
    }));
    setItems((prev) => [...prev, ...added]);
  };

  const applyToAll = () => {
    setItems((prev) =>
      prev.map((item) => ({
        ...item,
        subject_id: batchSubject || item.subject_id,
        resource_type: batchType,
        exam_category: batchExam,
        academic_year: batchYear,
      }))
    );
  };

  const handlePublishAll = async () => {
    setErrorMsg("");
    if (items.length === 0) return;

    for (const item of items) {
      if (!item.subject_id) {
        setErrorMsg("All files must have a subject selected.");
        return;
      }
    }

    setPublishing(true);

    try {
      const completedFiles = [];

      for (let i = 0; i < items.length; i++) {
        const item = items[i];

        // 1. Get signed upload URL to private public-files bucket
        const urlRes = await fetch("/api/admin/upload-url", {
          method: "POST",
          headers: {
            "Content-Type": "application/json",
            Authorization: `Bearer ${token}`,
          },
          body: JSON.stringify({
            file_name: item.file.name,
            content_type: item.file.type || "application/pdf",
            size_bytes: item.file.size,
          }),
        });

        const urlData = await urlRes.json();
        if (!urlRes.ok || !urlData.signed_url) {
          throw new Error(urlData.error || `Upload slot failed for ${item.file.name}`);
        }

        // 2. Direct upload to Supabase Storage
        const uploadRes = await fetch(urlData.signed_url, {
          method: "PUT",
          headers: { "Content-Type": item.file.type || "application/pdf" },
          body: item.file,
        });

        if (!uploadRes.ok) {
          throw new Error(`Upload failed for ${item.file.name}`);
        }

        completedFiles.push({
          subject_id: item.subject_id,
          resource_type: item.resource_type,
          exam_category: item.resource_type === "notes" ? null : item.exam_category,
          academic_year: item.resource_type === "notes" ? null : item.academic_year,
          title: item.title.trim() || item.file.name,
          unit: item.resource_type === "notes" ? item.unit : null,
          file_path: urlData.path,
          file_name: item.file.name,
          content_type: item.file.type || "application/pdf",
          size_bytes: item.file.size,
        });
      }

      // 3. Batch insert metadata into database
      const saveRes = await fetch("/api/admin/files", {
        method: "POST",
        headers: {
          "Content-Type": "application/json",
          Authorization: `Bearer ${token}`,
        },
        body: JSON.stringify(completedFiles),
      });

      if (!saveRes.ok) {
        throw new Error("Failed to register files in the catalog.");
      }

      onSuccess();
    } catch (err: any) {
      console.error(err);
      setErrorMsg(err.message || "Bulk upload failed.");
    } finally {
      setPublishing(false);
    }
  };

  return (
    <div className="space-y-6">
      {/* File Dropzone */}
      <div
        onClick={() => fileInputRef.current?.click()}
        className="p-8 border-2 border-dashed border-neutral-300 dark:border-neutral-700 hover:border-teal-500 rounded-3xl text-center cursor-pointer bg-white dark:bg-neutral-900 transition-colors"
      >
        <input
          ref={fileInputRef}
          type="file"
          multiple
          accept=".pdf,.jpg,.jpeg,.png,application/pdf,image/jpeg,image/png"
          onChange={handleFilesChosen}
          className="hidden"
        />
        <Upload size={32} className="mx-auto text-neutral-400 mb-2" />
        <p className="text-sm font-bold text-neutral-800 dark:text-neutral-200">
          Select files for Direct Bulk Upload
        </p>
        <p className="text-xs text-neutral-500 mt-1">
          Upload 10+ papers or notes at once directly to the private storage bucket.
        </p>
      </div>

      {/* Batch "Apply to All" Settings */}
      {items.length > 0 && (
        <div className="p-5 rounded-2xl border border-teal-200 dark:border-teal-900 bg-teal-50/50 dark:bg-teal-950/20 space-y-4">
          <div className="flex items-center justify-between">
            <h3 className="text-xs font-bold uppercase tracking-wider text-teal-800 dark:text-teal-300">
              Batch "Apply to All" Controls
            </h3>
            <button
              type="button"
              onClick={applyToAll}
              className="px-3 py-1.5 rounded-lg bg-teal-600 hover:bg-teal-700 text-white text-xs font-bold transition-colors"
            >
              Apply to All Files Below
            </button>
          </div>

          <div className="grid gap-3 sm:grid-cols-4">
            <div>
              <label className="block text-[11px] font-semibold text-neutral-600 dark:text-neutral-400 mb-1">
                Subject
              </label>
              <select
                value={batchSubject}
                onChange={(e) => setBatchSubject(e.target.value)}
                className="w-full h-9 rounded-lg border border-neutral-300 dark:border-neutral-700 bg-white dark:bg-neutral-900 px-2 text-xs outline-none"
              >
                <option value="">Select subject...</option>
                {subjects.map((s) => (
                  <option key={s.id} value={s.id}>
                    {s.name} ({s.abbreviation})
                  </option>
                ))}
              </select>
            </div>

            <div>
              <label className="block text-[11px] font-semibold text-neutral-600 dark:text-neutral-400 mb-1">
                Resource Type
              </label>
              <select
                value={batchType}
                onChange={(e) => setBatchType(e.target.value as any)}
                className="w-full h-9 rounded-lg border border-neutral-300 dark:border-neutral-700 bg-white dark:bg-neutral-900 px-2 text-xs outline-none"
              >
                <option value="question_paper">Question Paper</option>
                <option value="notes">Notes</option>
              </select>
            </div>

            {batchType === "question_paper" && (
              <>
                <div>
                  <label className="block text-[11px] font-semibold text-neutral-600 dark:text-neutral-400 mb-1">
                    Exam Category
                  </label>
                  <select
                    value={batchExam}
                    onChange={(e) => setBatchExam(e.target.value as any)}
                    className="w-full h-9 rounded-lg border border-neutral-300 dark:border-neutral-700 bg-white dark:bg-neutral-900 px-2 text-xs outline-none"
                  >
                    <option value="UT1">UT1</option>
                    <option value="SA">SA</option>
                  </select>
                </div>
                <div>
                  <label className="block text-[11px] font-semibold text-neutral-600 dark:text-neutral-400 mb-1">
                    Academic Year
                  </label>
                  <input
                    type="text"
                    value={batchYear}
                    onChange={(e) => setBatchYear(e.target.value)}
                    placeholder="2024-25"
                    className="w-full h-9 rounded-lg border border-neutral-300 dark:border-neutral-700 bg-white dark:bg-neutral-900 px-2 text-xs outline-none"
                  />
                </div>
              </>
            )}
          </div>
        </div>
      )}

      {/* Files Table */}
      {items.length > 0 && (
        <div className="overflow-x-auto rounded-2xl border border-neutral-200 dark:border-neutral-800 bg-white dark:bg-neutral-900">
          <table className="w-full text-left text-xs">
            <thead className="bg-neutral-50 dark:bg-neutral-800/50 text-neutral-600 dark:text-neutral-400 border-b border-neutral-200 dark:border-neutral-800">
              <tr>
                <th className="p-3">File</th>
                <th className="p-3">Title</th>
                <th className="p-3">Subject</th>
                <th className="p-3">Type</th>
                <th className="p-3">Exam / Unit</th>
                <th className="p-3">Year</th>
                <th className="p-3 text-right">Action</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-neutral-100 dark:divide-neutral-800">
              {items.map((item, idx) => (
                <tr key={item.id}>
                  <td className="p-3 font-medium truncate max-w-[140px]">{item.file.name}</td>
                  <td className="p-3">
                    <input
                      type="text"
                      value={item.title}
                      onChange={(e) => {
                        const val = e.target.value;
                        setItems((prev) =>
                          prev.map((it, i) => (i === idx ? { ...it, title: val } : it))
                        );
                      }}
                      className="w-48 h-8 rounded border border-neutral-300 dark:border-neutral-700 bg-transparent px-2 text-xs outline-none"
                    />
                  </td>
                  <td className="p-3">
                    <select
                      value={item.subject_id}
                      onChange={(e) => {
                        const val = e.target.value;
                        setItems((prev) =>
                          prev.map((it, i) => (i === idx ? { ...it, subject_id: val } : it))
                        );
                      }}
                      className="h-8 rounded border border-neutral-300 dark:border-neutral-700 bg-transparent px-2 text-xs outline-none"
                    >
                      {subjects.map((s) => (
                        <option key={s.id} value={s.id}>
                          {s.abbreviation} - {s.name}
                        </option>
                      ))}
                    </select>
                  </td>
                  <td className="p-3">
                    <select
                      value={item.resource_type}
                      onChange={(e) => {
                        const val = e.target.value as any;
                        setItems((prev) =>
                          prev.map((it, i) => (i === idx ? { ...it, resource_type: val } : it))
                        );
                      }}
                      className="h-8 rounded border border-neutral-300 dark:border-neutral-700 bg-transparent px-2 text-xs outline-none"
                    >
                      <option value="question_paper">Question Paper</option>
                      <option value="notes">Notes</option>
                    </select>
                  </td>
                  <td className="p-3">
                    {item.resource_type === "question_paper" ? (
                      <select
                        value={item.exam_category}
                        onChange={(e) => {
                          const val = e.target.value as any;
                          setItems((prev) =>
                            prev.map((it, i) => (i === idx ? { ...it, exam_category: val } : it))
                          );
                        }}
                        className="h-8 rounded border border-neutral-300 dark:border-neutral-700 bg-transparent px-2 text-xs outline-none"
                      >
                        <option value="UT1">UT1</option>
                        <option value="SA">SA</option>
                      </select>
                    ) : (
                      <input
                        type="text"
                        placeholder="Unit 1"
                        value={item.unit}
                        onChange={(e) => {
                          const val = e.target.value;
                          setItems((prev) =>
                            prev.map((it, i) => (i === idx ? { ...it, unit: val } : it))
                          );
                        }}
                        className="w-24 h-8 rounded border border-neutral-300 dark:border-neutral-700 bg-transparent px-2 text-xs outline-none"
                      />
                    )}
                  </td>
                  <td className="p-3">
                    <input
                      type="text"
                      value={item.academic_year}
                      onChange={(e) => {
                        const val = e.target.value;
                        setItems((prev) =>
                          prev.map((it, i) => (i === idx ? { ...it, academic_year: val } : it))
                        );
                      }}
                      className="w-20 h-8 rounded border border-neutral-300 dark:border-neutral-700 bg-transparent px-2 text-xs outline-none"
                    />
                  </td>
                  <td className="p-3 text-right">
                    <button
                      onClick={() => setItems((prev) => prev.filter((_, i) => i !== idx))}
                      className="p-1 rounded text-red-500 hover:bg-red-50 dark:hover:bg-red-950"
                    >
                      <X size={14} />
                    </button>
                  </td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      )}

      {errorMsg && (
        <div className="p-4 rounded-xl border border-red-200 dark:border-red-900 bg-red-50 dark:bg-red-950/40 text-red-700 dark:text-red-300 text-xs flex items-center gap-2">
          <AlertCircle size={16} className="shrink-0" />
          <span>{errorMsg}</span>
        </div>
      )}

      {items.length > 0 && (
        <div className="flex justify-end gap-3">
          <button
            onClick={() => setItems([])}
            className="px-4 py-2.5 rounded-xl border border-neutral-300 dark:border-neutral-700 text-xs font-semibold hover:bg-neutral-100 dark:hover:bg-neutral-800"
          >
            Clear All
          </button>
          <button
            onClick={handlePublishAll}
            disabled={publishing}
            className="inline-flex items-center gap-2 px-6 py-2.5 rounded-xl bg-teal-600 hover:bg-teal-700 disabled:opacity-50 text-white text-xs font-bold shadow-sm"
          >
            {publishing ? (
              <>
                <Loader2 size={15} className="animate-spin" />
                Publishing {items.length} Files...
              </>
            ) : (
              <>
                <Upload size={15} />
                Publish All {items.length} Files
              </>
            )}
          </button>
        </div>
      )}
    </div>
  );
}

// -------------------------------------------------------------
// 3. Review Queue Component
// -------------------------------------------------------------
function ReviewQueue({
  token,
  onCountChange,
}: {
  token: string;
  onCountChange: () => void;
}) {
  const [submissions, setSubmissions] = useState<any[]>([]);
  const [status, setStatus] = useState<"pending" | "approved" | "rejected">("pending");
  const [loading, setLoading] = useState(true);
  const [selectedIds, setSelectedIds] = useState<string[]>([]);
  const [previewItem, setPreviewItem] = useState<any | null>(null);

  useEffect(() => {
    fetchSubmissions();
  }, [status]);

  const fetchSubmissions = async () => {
    setLoading(true);
    try {
      const res = await fetch(`/api/admin/submissions?status=${status}`, {
        headers: { Authorization: `Bearer ${token}` },
      });
      const data = await res.json();
      setSubmissions(data || []);
      setSelectedIds([]);
    } catch (e) {
      console.error(e);
    } finally {
      setLoading(false);
    }
  };

  const handleReview = async (id: string, decision: "approve" | "reject") => {
    try {
      const res = await fetch("/api/admin/submissions", {
        method: "PATCH",
        headers: {
          "Content-Type": "application/json",
          Authorization: `Bearer ${token}`,
        },
        body: JSON.stringify({ id, decision }),
      });
      if (res.ok) {
        setSubmissions((prev) => prev.filter((s) => s.id !== id));
        onCountChange();
      }
    } catch (e) {
      console.error(e);
    }
  };

  const handleBulkAction = async (decision: "approve" | "reject") => {
    for (const id of selectedIds) {
      await handleReview(id, decision);
    }
    fetchSubmissions();
  };

  const handleDelete = async (id: string) => {
    if (!confirm("Are you sure you want to permanently delete this submission?")) return;
    try {
      await fetch(`/api/admin/submissions?id=${id}`, {
        method: "DELETE",
        headers: { Authorization: `Bearer ${token}` },
      });
      setSubmissions((prev) => prev.filter((s) => s.id !== id));
      onCountChange();
    } catch (e) {
      console.error(e);
    }
  };

  return (
    <div className="space-y-6">
      {/* Filter Tabs */}
      <div className="flex items-center justify-between">
        <div className="flex gap-2">
          {(["pending", "approved", "rejected"] as const).map((s) => (
            <button
              key={s}
              onClick={() => setStatus(s)}
              className={`px-4 py-1.5 rounded-xl text-xs font-semibold capitalize transition-colors ${
                status === s
                  ? "bg-teal-600 text-white"
                  : "border border-neutral-300 dark:border-neutral-700 text-neutral-600 dark:text-neutral-400 hover:bg-neutral-100 dark:hover:bg-neutral-800"
              }`}
            >
              {s}
            </button>
          ))}
        </div>

        {status === "pending" && selectedIds.length > 0 && (
          <div className="flex gap-2">
            <button
              onClick={() => handleBulkAction("approve")}
              className="px-3 py-1.5 rounded-lg bg-teal-600 text-white text-xs font-bold"
            >
              Approve Selected ({selectedIds.length})
            </button>
            <button
              onClick={() => handleBulkAction("reject")}
              className="px-3 py-1.5 rounded-lg border border-red-300 text-red-600 text-xs font-bold"
            >
              Reject Selected
            </button>
          </div>
        )}
      </div>

      {loading ? (
        <div className="p-8 text-center">
          <Loader2 size={24} className="animate-spin text-teal-600 mx-auto" />
        </div>
      ) : submissions.length === 0 ? (
        <div className="p-12 text-center rounded-2xl border border-dashed border-neutral-300 dark:border-neutral-800 bg-white dark:bg-neutral-900">
          <CheckCheck size={32} className="mx-auto text-teal-600 mb-2" />
          <h3 className="text-base font-semibold">No {status} submissions</h3>
          <p className="text-xs text-neutral-500 mt-1">
            {status === "pending" ? "The moderation queue is all caught up." : "No records found in this category."}
          </p>
        </div>
      ) : (
        <div className="space-y-3">
          {submissions.map((sub) => (
            <div
              key={sub.id}
              className="p-5 rounded-2xl border border-neutral-200 dark:border-neutral-800 bg-white dark:bg-neutral-900 flex flex-col sm:flex-row sm:items-center justify-between gap-4"
            >
              <div className="flex items-start gap-3">
                {status === "pending" && (
                  <input
                    type="checkbox"
                    checked={selectedIds.includes(sub.id)}
                    onChange={(e) => {
                      if (e.target.checked) setSelectedIds((prev) => [...prev, sub.id]);
                      else setSelectedIds((prev) => prev.filter((id) => id !== sub.id));
                    }}
                    className="mt-1 rounded"
                  />
                )}
                <div>
                  <div className="flex items-center gap-2">
                    <span className="text-[10px] font-bold px-2 py-0.5 rounded-full bg-teal-50 dark:bg-teal-950/60 text-teal-700 dark:text-teal-300">
                      {sub.exam_category} &bull; {sub.academic_year}
                    </span>
                    <span className="text-xs font-bold text-neutral-700 dark:text-neutral-300">
                      {sub.subjects?.name} ({sub.subjects?.abbreviation})
                    </span>
                  </div>
                  <h4 className="mt-2 text-sm font-bold text-neutral-900 dark:text-neutral-100">
                    {sub.title || sub.file_name}
                  </h4>
                  <p className="mt-1 text-xs text-neutral-500">
                    File: {sub.file_name} ({(sub.size_bytes / 1024 / 1024).toFixed(1)} MB)
                    {sub.contact_email && ` &bull; Contact: ${sub.contact_email}`}
                  </p>
                </div>
              </div>

              <div className="flex items-center gap-2 self-end sm:self-center">
                {status === "pending" ? (
                  <>
                    <button
                      onClick={() => handleReview(sub.id, "reject")}
                      className="px-3 py-1.5 rounded-lg border border-red-200 text-red-600 hover:bg-red-50 text-xs font-semibold"
                    >
                      Reject
                    </button>
                    <button
                      onClick={() => handleReview(sub.id, "approve")}
                      className="inline-flex items-center gap-1 px-3 py-1.5 rounded-lg bg-teal-600 hover:bg-teal-700 text-white text-xs font-semibold"
                    >
                      <Check size={14} />
                      Approve & Publish
                    </button>
                  </>
                ) : (
                  <button
                    onClick={() => handleDelete(sub.id)}
                    className="p-1.5 rounded-lg text-red-500 hover:bg-red-50"
                  >
                    <Trash2 size={16} />
                  </button>
                )}
              </div>
            </div>
          ))}
        </div>
      )}
    </div>
  );
}

// -------------------------------------------------------------
// 4. Library Management Component (Edit, Move, Delete, Counts)
// -------------------------------------------------------------
function LibraryManagement({
  token,
  subjects,
  onRefresh,
}: {
  token: string;
  subjects: any[];
  onRefresh: () => void;
}) {
  const [files, setFiles] = useState<any[]>([]);
  const [loading, setLoading] = useState(true);
  const [search, setSearch] = useState("");
  const [editingFile, setEditingFile] = useState<any | null>(null);

  useEffect(() => {
    fetchFiles();
  }, []);

  const fetchFiles = async () => {
    try {
      const res = await fetch("/api/admin/files", {
        headers: { Authorization: `Bearer ${token}` },
      });
      const data = await res.json();
      setFiles(data || []);
    } catch (e) {
      console.error(e);
    } finally {
      setLoading(false);
    }
  };

  const handleDelete = async (id: string, title: string) => {
    if (!confirm(`Are you sure you want to delete "${title}"?`)) return;
    try {
      await fetch(`/api/admin/files?id=${id}`, {
        method: "DELETE",
        headers: { Authorization: `Bearer ${token}` },
      });
      setFiles((prev) => prev.filter((f) => f.id !== id));
      onRefresh();
    } catch (e) {
      console.error(e);
    }
  };

  const handleUpdate = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!editingFile) return;

    try {
      const res = await fetch("/api/admin/files", {
        method: "PATCH",
        headers: {
          "Content-Type": "application/json",
          Authorization: `Bearer ${token}`,
        },
        body: JSON.stringify(editingFile),
      });

      if (res.ok) {
        setEditingFile(null);
        fetchFiles();
        onRefresh();
      }
    } catch (e) {
      console.error(e);
    }
  };

  const filtered = files.filter(
    (f) =>
      f.title?.toLowerCase().includes(search.toLowerCase()) ||
      f.subjects?.name?.toLowerCase().includes(search.toLowerCase())
  );

  return (
    <div className="space-y-6">
      <div className="flex items-center justify-between gap-4">
        <input
          type="text"
          value={search}
          onChange={(e) => setSearch(e.target.value)}
          placeholder="Search published files..."
          className="h-10 w-72 rounded-xl border border-neutral-300 dark:border-neutral-700 bg-white dark:bg-neutral-900 px-3 text-xs outline-none"
        />
        <span className="text-xs text-neutral-500">{filtered.length} files in catalog</span>
      </div>

      {loading ? (
        <div className="p-8 text-center">
          <Loader2 size={24} className="animate-spin text-teal-600 mx-auto" />
        </div>
      ) : (
        <div className="rounded-2xl border border-neutral-200 dark:border-neutral-800 bg-white dark:bg-neutral-900 overflow-hidden">
          <table className="w-full text-left text-xs">
            <thead className="bg-neutral-50 dark:bg-neutral-800/50 text-neutral-600 dark:text-neutral-400 border-b border-neutral-200 dark:border-neutral-800">
              <tr>
                <th className="p-3">Title</th>
                <th className="p-3">Subject</th>
                <th className="p-3">Type</th>
                <th className="p-3">Year / Unit</th>
                <th className="p-3">Downloads</th>
                <th className="p-3 text-right">Actions</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-neutral-100 dark:divide-neutral-800">
              {filtered.map((file) => (
                <tr key={file.id}>
                  <td className="p-3 font-semibold text-neutral-900 dark:text-neutral-100 max-w-[220px] truncate">
                    {file.title}
                  </td>
                  <td className="p-3 text-neutral-600 dark:text-neutral-400">
                    {file.subjects?.name} ({file.subjects?.abbreviation})
                  </td>
                  <td className="p-3">
                    <span className="px-2 py-0.5 rounded-full bg-neutral-100 dark:bg-neutral-800 text-[10px] font-semibold">
                      {file.resource_type === "notes" ? "Notes" : file.exam_category}
                    </span>
                  </td>
                  <td className="p-3 text-neutral-500">{file.academic_year || file.unit || "—"}</td>
                  <td className="p-3 font-mono font-medium">{file.download_count}</td>
                  <td className="p-3 text-right">
                    <div className="inline-flex gap-2">
                      <button
                        onClick={() => setEditingFile(file)}
                        className="p-1.5 rounded-lg border border-neutral-200 dark:border-neutral-700 hover:bg-neutral-100 dark:hover:bg-neutral-800 text-neutral-600"
                        title="Edit metadata / move subject"
                      >
                        <Edit2 size={13} />
                      </button>
                      <button
                        onClick={() => handleDelete(file.id, file.title)}
                        className="p-1.5 rounded-lg border border-red-200 dark:border-red-900 hover:bg-red-50 text-red-500"
                        title="Delete file"
                      >
                        <Trash2 size={13} />
                      </button>
                    </div>
                  </td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      )}

      {/* Edit / Move Modal */}
      {editingFile && (
        <div className="fixed inset-0 z-50 flex items-center justify-center bg-black/60 p-4 backdrop-blur-sm">
          <div className="w-full max-w-lg rounded-2xl bg-white dark:bg-neutral-900 p-6 border border-neutral-200 dark:border-neutral-800 shadow-xl space-y-4">
            <div className="flex items-center justify-between border-b pb-3">
              <h3 className="text-sm font-bold">Edit Resource / Move Subject</h3>
              <button onClick={() => setEditingFile(null)}>
                <X size={16} />
              </button>
            </div>

            <form onSubmit={handleUpdate} className="space-y-4 text-xs">
              <div>
                <label className="block font-semibold mb-1">Title</label>
                <input
                  type="text"
                  value={editingFile.title}
                  onChange={(e) => setEditingFile({ ...editingFile, title: e.target.value })}
                  className="w-full h-9 rounded-lg border border-neutral-300 dark:border-neutral-700 px-3 outline-none"
                  required
                />
              </div>

              <div>
                <label className="block font-semibold mb-1">Subject (Move to another subject)</label>
                <select
                  value={editingFile.subject_id}
                  onChange={(e) => setEditingFile({ ...editingFile, subject_id: e.target.value })}
                  className="w-full h-9 rounded-lg border border-neutral-300 dark:border-neutral-700 px-3 outline-none"
                >
                  {subjects.map((s) => (
                    <option key={s.id} value={s.id}>
                      {s.name} ({s.abbreviation})
                    </option>
                  ))}
                </select>
              </div>

              {editingFile.resource_type === "question_paper" ? (
                <div className="grid grid-cols-2 gap-3">
                  <div>
                    <label className="block font-semibold mb-1">Exam Category</label>
                    <select
                      value={editingFile.exam_category}
                      onChange={(e) => setEditingFile({ ...editingFile, exam_category: e.target.value })}
                      className="w-full h-9 rounded-lg border border-neutral-300 dark:border-neutral-700 px-3 outline-none"
                    >
                      <option value="UT1">UT1</option>
                      <option value="SA">SA</option>
                    </select>
                  </div>
                  <div>
                    <label className="block font-semibold mb-1">Academic Year</label>
                    <input
                      type="text"
                      value={editingFile.academic_year || ""}
                      onChange={(e) => setEditingFile({ ...editingFile, academic_year: e.target.value })}
                      className="w-full h-9 rounded-lg border border-neutral-300 dark:border-neutral-700 px-3 outline-none"
                    />
                  </div>
                </div>
              ) : (
                <div>
                  <label className="block font-semibold mb-1">Unit / Chapter</label>
                  <input
                    type="text"
                    value={editingFile.unit || ""}
                    onChange={(e) => setEditingFile({ ...editingFile, unit: e.target.value })}
                    className="w-full h-9 rounded-lg border border-neutral-300 dark:border-neutral-700 px-3 outline-none"
                  />
                </div>
              )}

              <div className="flex justify-end gap-2 pt-3">
                <button
                  type="button"
                  onClick={() => setEditingFile(null)}
                  className="px-4 py-2 rounded-lg border"
                >
                  Cancel
                </button>
                <button type="submit" className="px-4 py-2 rounded-lg bg-teal-600 text-white font-bold">
                  Save Changes
                </button>
              </div>
            </form>
          </div>
        </div>
      )}
    </div>
  );
}

// -------------------------------------------------------------
// 5. Structure & Departments Management
// -------------------------------------------------------------
function StructureManagement({
  token,
  departments,
  years,
  subjects,
  onRefresh,
}: {
  token: string;
  departments: any[];
  years: any[];
  subjects: any[];
  onRefresh: () => void;
}) {
  const [newSubName, setNewSubName] = useState("");
  const [newSubAbbr, setNewSubAbbr] = useState("");
  const [newSubYear, setNewSubYear] = useState("");
  const [newSubDept, setNewSubDept] = useState("");
  const [newSubSem, setNewSubSem] = useState("1");
  const [newSubBranch, setNewSubBranch] = useState("Common");
  const [newSubPractical, setNewSubPractical] = useState(false);
  const [savingSub, setSavingSub] = useState(false);
  const [subMsg, setSubMsg] = useState("");
  const [searchSubject, setSearchSubject] = useState("");

  const handleDeleteSubject = async (id: string, name: string, fileCount: number) => {
    const warning =
      fileCount > 0
        ? `Warning: "${name}" currently has ${fileCount} uploaded file(s). Deleting this subject will also delete its files. Proceed?`
        : `Are you sure you want to permanently delete subject "${name}"?`;

    if (!confirm(warning)) return;

    try {
      const res = await fetch(`/api/admin/subjects?id=${encodeURIComponent(id)}`, {
        method: "DELETE",
        headers: { Authorization: `Bearer ${token}` },
      });

      if (!res.ok) {
        const data = await res.json();
        throw new Error(data.error || "Could not delete subject.");
      }

      onRefresh();
    } catch (err: any) {
      alert(err.message || "Failed to delete subject");
    }
  };

  const toggleDeptLive = async (id: string, currentLive: boolean) => {
    try {
      await fetch("/api/admin/departments", {
        method: "PATCH",
        headers: {
          "Content-Type": "application/json",
          Authorization: `Bearer ${token}`,
        },
        body: JSON.stringify({ id, live: !currentLive }),
      });
      onRefresh();
    } catch (e) {
      console.error(e);
    }
  };

  const handleCreateSubject = async (e: React.FormEvent) => {
    e.preventDefault();
    setSavingSub(true);
    setSubMsg("");

    try {
      const isFY = !newSubYear;
      const res = await fetch("/api/admin/subjects", {
        method: "POST",
        headers: {
          "Content-Type": "application/json",
          Authorization: `Bearer ${token}`,
        },
        body: JSON.stringify({
          name: newSubName,
          abbreviation: newSubAbbr,
          year_id: isFY ? null : newSubYear,
          department_id: isFY ? null : newSubDept,
          semester: isFY ? null : Number(newSubSem),
          branch_tag: newSubBranch || null,
          is_practical: newSubPractical,
        }),
      });

      if (!res.ok) {
        const data = await res.json();
        throw new Error(data.error || "Could not create subject.");
      }

      setNewSubName("");
      setNewSubAbbr("");
      onRefresh();
    } catch (err: any) {
      setSubMsg(err.message || "Failed to add subject");
    } finally {
      setSavingSub(false);
    }
  };

  return (
    <div className="space-y-8">
      {/* Department Live Flag Toggle */}
      <div className="rounded-2xl border border-neutral-200 dark:border-neutral-800 bg-white dark:bg-neutral-900 p-6 space-y-4">
        <div>
          <h2 className="text-sm font-bold text-neutral-900 dark:text-neutral-100">
            Departments & Live Status
          </h2>
          <p className="text-xs text-neutral-500 mt-0.5">
            Toggle department live status without modifying any code. Only live departments can be opened by students.
          </p>
        </div>

        <div className="grid gap-3 sm:grid-cols-2 lg:grid-cols-3">
          {departments.map((d) => (
            <div
              key={d.id}
              className="p-4 rounded-xl border border-neutral-200 dark:border-neutral-800 flex items-center justify-between"
            >
              <div>
                <h4 className="text-xs font-bold text-neutral-900 dark:text-neutral-100">{d.name}</h4>
                <span className="text-[10px] text-neutral-400">{d.slug}</span>
              </div>
              <button
                onClick={() => toggleDeptLive(d.id, d.live)}
                className={`px-3 py-1.5 rounded-lg text-xs font-bold transition-colors ${
                  d.live
                    ? "bg-emerald-600 text-white"
                    : "border border-neutral-300 dark:border-neutral-700 text-neutral-500"
                }`}
              >
                {d.live ? "Live" : "Coming Soon"}
              </button>
            </div>
          ))}
        </div>
      </div>

      {/* Add New Subject */}
      <div className="rounded-2xl border border-neutral-200 dark:border-neutral-800 bg-white dark:bg-neutral-900 p-6 space-y-4">
        <div>
          <h2 className="text-sm font-bold text-neutral-900 dark:text-neutral-100">
            Add New Subject
          </h2>
          <p className="text-xs text-neutral-500 mt-0.5">
            Leave Year and Department empty to add a First Year subject. Second year onwards require both.
          </p>
        </div>

        {subMsg && <p className="text-xs text-red-500">{subMsg}</p>}

        <form onSubmit={handleCreateSubject} className="grid gap-3 sm:grid-cols-3 text-xs">
          <div>
            <label className="block font-semibold mb-1">Subject Name *</label>
            <input
              type="text"
              required
              value={newSubName}
              onChange={(e) => setNewSubName(e.target.value)}
              placeholder="e.g. Compiler Design"
              className="w-full h-9 rounded-lg border border-neutral-300 dark:border-neutral-700 px-3 outline-none"
            />
          </div>

          <div>
            <label className="block font-semibold mb-1">Abbreviation *</label>
            <input
              type="text"
              required
              value={newSubAbbr}
              onChange={(e) => setNewSubAbbr(e.target.value)}
              placeholder="e.g. CD"
              className="w-full h-9 rounded-lg border border-neutral-300 dark:border-neutral-700 px-3 outline-none"
            />
          </div>

          <div>
            <label className="block font-semibold mb-1">Year</label>
            <select
              value={newSubYear}
              onChange={(e) => setNewSubYear(e.target.value)}
              className="w-full h-9 rounded-lg border border-neutral-300 dark:border-neutral-700 px-3 outline-none"
            >
              <option value="">First Year (Foundation)</option>
              {years.map((y) => (
                <option key={y.id} value={y.id}>
                  {y.name} ({y.code})
                </option>
              ))}
            </select>
          </div>

          {newSubYear && (
            <>
              <div>
                <label className="block font-semibold mb-1">Department</label>
                <select
                  value={newSubDept}
                  onChange={(e) => setNewSubDept(e.target.value)}
                  className="w-full h-9 rounded-lg border border-neutral-300 dark:border-neutral-700 px-3 outline-none"
                >
                  <option value="">Select Department...</option>
                  {departments.map((d) => (
                    <option key={d.id} value={d.id}>
                      {d.name}
                    </option>
                  ))}
                </select>
              </div>

              <div>
                <label className="block font-semibold mb-1">Semester</label>
                <select
                  value={newSubSem}
                  onChange={(e) => setNewSubSem(e.target.value)}
                  className="w-full h-9 rounded-lg border border-neutral-300 dark:border-neutral-700 px-3 outline-none"
                >
                  <option value="1">Semester 1</option>
                  <option value="2">Semester 2</option>
                </select>
              </div>
            </>
          )}

          <div className="flex items-center gap-2 pt-5">
            <label className="inline-flex items-center gap-2 font-semibold">
              <input
                type="checkbox"
                checked={newSubPractical}
                onChange={(e) => setNewSubPractical(e.target.checked)}
                className="rounded"
              />
              Practical Subject
            </label>
          </div>

          <div className="sm:col-span-3 flex justify-end">
            <button
              type="submit"
              disabled={savingSub}
              className="px-5 py-2.5 rounded-xl bg-teal-600 hover:bg-teal-700 text-white text-xs font-bold transition-colors"
            >
              {savingSub ? "Creating..." : "Create Subject"}
            </button>
          </div>
        </form>
      </div>

      {/* 3. Subject Catalog Management & Deletion */}
      <div className="rounded-2xl border border-neutral-200 dark:border-neutral-800 bg-white dark:bg-neutral-900 p-6 space-y-4">
        <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4">
          <div>
            <h2 className="text-sm font-bold text-neutral-900 dark:text-neutral-100">
              Manage Existing Subjects ({subjects.length})
            </h2>
            <p className="text-xs text-neutral-500 mt-0.5">
              Review all catalog subjects or permanently delete subjects (e.g. IKS, Workshop) that do not require papers or notes.
            </p>
          </div>
          <input
            type="text"
            value={searchSubject}
            onChange={(e) => setSearchSubject(e.target.value)}
            placeholder="Search subjects by name or code..."
            className="h-9 w-64 rounded-xl border border-neutral-300 dark:border-neutral-700 bg-transparent px-3 text-xs outline-none"
          />
        </div>

        <div className="overflow-x-auto rounded-xl border border-neutral-200 dark:border-neutral-800">
          <table className="w-full text-left text-xs">
            <thead className="bg-neutral-50 dark:bg-neutral-800/50 text-neutral-500 border-b border-neutral-200 dark:border-neutral-800">
              <tr>
                <th className="p-3">Subject Name</th>
                <th className="p-3">Abbr</th>
                <th className="p-3">Classification</th>
                <th className="p-3">Files Uploaded</th>
                <th className="p-3 text-right">Actions</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-neutral-100 dark:divide-neutral-800">
              {subjects
                .filter(
                  (s) =>
                    !searchSubject.trim() ||
                    s.name.toLowerCase().includes(searchSubject.toLowerCase()) ||
                    s.abbreviation.toLowerCase().includes(searchSubject.toLowerCase())
                )
                .map((s) => (
                  <tr key={s.id} className="hover:bg-neutral-50 dark:hover:bg-neutral-800/30">
                    <td className="p-3 font-semibold text-neutral-900 dark:text-neutral-100">
                      {s.name}
                    </td>
                    <td className="p-3 font-mono text-[11px] font-bold text-teal-700 dark:text-teal-400">
                      {s.abbreviation}
                    </td>
                    <td className="p-3 text-neutral-500">
                      {s.year_id
                        ? `${s.years?.code || "SY+"} · ${s.departments?.name || "Department"}`
                        : `First Year (${s.branch_tag || "Common"})`}
                      {s.is_practical && " · Practical"}
                    </td>
                    <td className="p-3">
                      <span
                        className={`px-2 py-0.5 rounded-full text-[10px] font-bold ${
                          (s.file_count || 0) > 0
                            ? "bg-emerald-100 text-emerald-800 dark:bg-emerald-950/60 dark:text-emerald-300"
                            : "bg-neutral-100 text-neutral-500 dark:bg-neutral-800"
                        }`}
                      >
                        {s.file_count || 0} {s.file_count === 1 ? "file" : "files"}
                      </span>
                    </td>
                    <td className="p-3 text-right">
                      <button
                        onClick={() => handleDeleteSubject(s.id, s.name, s.file_count || 0)}
                        className="inline-flex items-center gap-1 px-2.5 py-1.5 rounded-lg border border-red-200 dark:border-red-900 text-red-600 hover:bg-red-50 dark:hover:bg-red-950 text-xs font-semibold transition-colors"
                        title="Delete Subject"
                      >
                        <Trash2 size={13} />
                        Delete
                      </button>
                    </td>
                  </tr>
                ))}
            </tbody>
          </table>
        </div>
      </div>
    </div>
  );
}
