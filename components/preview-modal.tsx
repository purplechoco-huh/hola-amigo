"use client";

import { useEffect } from "react";
import { X, Download, FileText } from "lucide-react";

interface PreviewModalProps {
  isOpen: boolean;
  onClose: () => void;
  fileId: string;
  fileName: string;
  title: string;
  contentType: string;
}

export function PreviewModal({
  isOpen,
  onClose,
  fileId,
  fileName,
  title,
  contentType,
}: PreviewModalProps) {
  useEffect(() => {
    const handleKeyDown = (e: KeyboardEvent) => {
      if (e.key === "Escape") onClose();
    };
    if (isOpen) {
      document.body.style.overflow = "hidden";
      window.addEventListener("keydown", handleKeyDown);
    }
    return () => {
      document.body.style.overflow = "auto";
      window.removeEventListener("keydown", handleKeyDown);
    };
  }, [isOpen, onClose]);

  if (!isOpen) return null;

  const previewUrl = `/api/file/${fileId}`;
  const downloadUrl = `/api/file/${fileId}?download=1`;
  const isImage = contentType.startsWith("image/");
  const isPdf = contentType === "application/pdf";

  return (
    <div className="fixed inset-0 z-50 flex items-center justify-center bg-black/70 p-4 sm:p-6 backdrop-blur-sm animate-in fade-in duration-200">
      <div className="relative flex flex-col w-full max-w-4xl h-[90vh] rounded-2xl bg-white dark:bg-neutral-900 border border-neutral-200 dark:border-neutral-800 shadow-2xl overflow-hidden">
        {/* Header */}
        <div className="flex items-center justify-between border-b border-neutral-200 dark:border-neutral-800 px-5 py-3">
          <div className="flex items-center gap-2 min-w-0 pr-4">
            <FileText size={18} className="text-teal-600 shrink-0" />
            <h3 className="text-sm font-semibold text-neutral-900 dark:text-neutral-100 truncate">
              {title}
            </h3>
          </div>
          <div className="flex items-center gap-2 shrink-0">
            <a
              href={downloadUrl}
              className="inline-flex items-center gap-1.5 px-3 py-1.5 rounded-lg bg-teal-600 hover:bg-teal-700 text-white text-xs font-medium transition-colors"
            >
              <Download size={14} />
              Download
            </a>
            <button
              onClick={onClose}
              className="p-1.5 rounded-lg text-neutral-500 hover:bg-neutral-100 dark:hover:bg-neutral-800 transition-colors"
              aria-label="Close preview"
            >
              <X size={18} />
            </button>
          </div>
        </div>

        {/* Content Viewer */}
        <div className="flex-1 overflow-auto bg-neutral-100 dark:bg-neutral-950 p-4 flex items-center justify-center">
          {isImage ? (
            <img
              src={previewUrl}
              alt={title}
              className="max-h-full max-w-full object-contain rounded-lg shadow-md"
            />
          ) : isPdf ? (
            <iframe
              src={previewUrl}
              title={title}
              className="w-full h-full rounded-lg border-0 bg-white"
            />
          ) : (
            <div className="text-center p-8">
              <p className="text-sm text-neutral-500 dark:text-neutral-400">
                Preview not supported for this file format.
              </p>
              <a
                href={downloadUrl}
                className="mt-4 inline-flex items-center gap-2 px-4 py-2 rounded-lg bg-teal-600 text-white text-sm font-medium"
              >
                <Download size={16} />
                Download to view ({fileName})
              </a>
            </div>
          )}
        </div>
      </div>
    </div>
  );
}
