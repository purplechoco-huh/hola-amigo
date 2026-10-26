"use client";

import { useState, useEffect } from "react";
import Link from "next/link";
import { Search, X, Loader2, Clock3 } from "lucide-react";

interface SearchSubject {
  id: string;
  name: string;
  abbreviation: string;
  branch_tag?: string;
}

interface SearchFile {
  id: string;
  title: string;
  resource_type: string;
  exam_category?: string;
  academic_year?: string;
  subject_id: string;
  subjects?: { name: string; abbreviation: string };
}

export function GlobalSearch() {
  const [query, setQuery] = useState("");
  const [debounced, setDebounced] = useState("");
  const [loading, setLoading] = useState(false);
  const [results, setResults] = useState<{ subjects: SearchSubject[]; files: SearchFile[] }>({
    subjects: [],
    files: [],
  });

  useEffect(() => {
    const timer = setTimeout(() => setDebounced(query.trim()), 250);
    return () => clearTimeout(timer);
  }, [query]);

  useEffect(() => {
    if (debounced.length < 2) {
      setResults({ subjects: [], files: [] });
      setLoading(false);
      return;
    }

    let active = true;
    setLoading(true);

    fetch(`/api/search?q=${encodeURIComponent(debounced)}`)
      .then((res) => res.json())
      .then((data) => {
        if (active) {
          setResults({ subjects: data.subjects || [], files: data.files || [] });
          setLoading(false);
        }
      })
      .catch(() => {
        if (active) setLoading(false);
      });

    return () => {
      active = false;
    };
  }, [debounced]);

  const hasResults = results.subjects.length > 0 || results.files.length > 0;

  return (
    <div className="relative w-full max-w-[565px]">
      <div className="flex items-center rounded-[18px] border border-[#c5ddda] dark:border-[#2b444c] bg-[#fbfefd] dark:bg-[#16272e] p-2 shadow-[0_14px_45px_rgba(35,100,113,.09)] focus-within:border-[#58a7ad] focus-within:ring-4 focus-within:ring-[#7bc8bd]/20 transition-all">
        <Search className="ml-3 text-[#5f8993] dark:text-[#7ba1a8] shrink-0" size={20} />
        <input
          type="text"
          value={query}
          onChange={(e) => setQuery(e.target.value)}
          placeholder="Search subjects, papers, notes…"
          className="h-11 min-w-0 flex-1 bg-transparent px-3 text-sm text-[#123c52] dark:text-[#e8f3f2] placeholder:text-[#91a9ae] dark:placeholder:text-[#6a878e] outline-none"
        />
        {loading && <Loader2 size={16} className="mr-2 animate-spin text-[#145b76] dark:text-[#58c0b5]" />}
        {query && !loading && (
          <button
            onClick={() => setQuery("")}
            aria-label="Clear search"
            className="mr-2 rounded-full p-2 text-[#78969b] hover:bg-[#e8f3f1] dark:hover:bg-[#1f3740] transition-colors"
          >
            <X size={15} />
          </button>
        )}
        <button
          onClick={() => setDebounced(query.trim())}
          className="rounded-[13px] bg-[#145b76] hover:bg-[#0d4d67] dark:bg-[#207c8c] dark:hover:bg-[#2892a4] px-5 py-3 text-[12px] font-bold text-white transition shrink-0"
        >
          Search
        </button>
      </div>

      {debounced.length >= 2 && (
        <div className="absolute left-0 right-0 top-[calc(100%+8px)] z-50 overflow-hidden rounded-2xl border border-[#d2e3e0] dark:border-[#263e46] bg-[#fbfefd] dark:bg-[#16272e] p-2 shadow-xl">
          {loading ? (
            <div className="p-4 text-center text-sm text-[#64808a] dark:text-[#8ca5ab]">Searching the library…</div>
          ) : !hasResults ? (
            <div className="p-4 text-center text-sm text-[#64808a] dark:text-[#8ca5ab]">No matches yet. Try a subject abbreviation.</div>
          ) : (
            <div className="max-h-80 overflow-y-auto space-y-1">
              {results.subjects.map((s) => (
                <Link
                  key={`sub-${s.id}`}
                  href={`/subjects/${s.id}`}
                  onClick={() => setQuery("")}
                  className="flex items-center justify-between rounded-xl px-3 py-2.5 hover:bg-[#eaf5f2] dark:hover:bg-[#1e3842] transition-colors"
                >
                  <div>
                    <b className="block text-sm text-[#18475a] dark:text-[#e8f3f2]">{s.name}</b>
                    <span className="text-xs text-[#729097] dark:text-[#8ba5ab]">{s.abbreviation}</span>
                  </div>
                  <span className="text-[10px] font-bold uppercase tracking-wider text-[#3d857b] dark:text-[#6ec5b3] bg-[#e1f1ec] dark:bg-[#1e3e3b] px-2 py-0.5 rounded-full">
                    Subject
                  </span>
                </Link>
              ))}
              {results.files.map((f) => (
                <Link
                  key={`file-${f.id}`}
                  href={`/subjects/${f.subject_id}`}
                  onClick={() => setQuery("")}
                  className="flex items-center justify-between rounded-xl px-3 py-2.5 hover:bg-[#eaf5f2] dark:hover:bg-[#1e3842] transition-colors"
                >
                  <div className="min-w-0 pr-3">
                    <b className="block text-sm text-[#18475a] dark:text-[#e8f3f2] truncate">{f.title}</b>
                    <span className="text-xs text-[#729097] dark:text-[#8ba5ab]">
                      {f.subjects?.name || "Subject"} · {f.resource_type === "notes" ? "Notes" : f.exam_category}
                    </span>
                  </div>
                  <span className="text-[10px] font-bold uppercase tracking-wider text-[#24677e] dark:text-[#61b8d1] bg-[#e1edf5] dark:bg-[#1a3848] px-2 py-0.5 rounded-full shrink-0">
                    Resource
                  </span>
                </Link>
              ))}
            </div>
          )}
        </div>
      )}

      <div className="mt-3 flex items-center gap-2 text-[11px] text-[#79949a] dark:text-[#78969e]">
        <Clock3 size={13} />
        Search by subject name, abbreviation or paper title
      </div>
    </div>
  );
}
