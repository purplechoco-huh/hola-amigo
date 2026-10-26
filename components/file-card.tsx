"use client";

import { useState } from "react";
import { Download, Eye, FileText, Image, Calendar, HardDrive } from "lucide-react";
import { PreviewModal } from "@/components/preview-modal";

export interface FileItem {
  id: string;
  title: string;
  resource_type: "question_paper" | "notes";
  exam_category?: "UT1" | "SA" | null;
  academic_year?: string | null;
  unit?: string | null;
  file_name: string;
  content_type: string;
  size_bytes: number;
  download_count: number;
}

export function FileCard({ file }: { file: FileItem }) {
  const [previewOpen, setPreviewOpen] = useState(false);
  const [downloadCount, setDownloadCount] = useState(file.download_count);

  const formatSize = (bytes: number) => {
    if (bytes < 1024 * 1024) {
      return `${Math.round(bytes / 1024)} KB`;
    }
    return `${(bytes / (1024 * 1024)).toFixed(1)} MB`;
  };

  const handleDownloadClick = () => {
    setDownloadCount((prev) => prev + 1);
  };

  const isImage = file.content_type.startsWith("image/");

  return (
    <>
      <div className="flex flex-col justify-between rounded-[20px] border border-[#d8e6e3] dark:border-[#223940] bg-[#f9fcfb] dark:bg-[#14262d] p-5 shadow-sm hover:shadow-md hover:border-[#a8d0ca] transition-all">
        <div>
          <div className="flex items-start justify-between gap-3">
            <div className="flex items-center gap-2.5">
              <span className="grid h-10 w-10 shrink-0 place-items-center rounded-xl bg-[#e1f0ec] dark:bg-[#193a38] text-[#33818a] dark:text-[#6ec5b3]">
                {isImage ? <Image size={19} /> : <FileText size={19} />}
              </span>
              <span className="text-[11px] font-bold px-2.5 py-1 rounded-full bg-[#e8f3f0] dark:bg-[#193439] text-[#2d6b75] dark:text-[#7ad0c2]">
                {file.resource_type === "notes" ? "Notes" : file.exam_category || "Paper"}
              </span>
            </div>
            <span className="text-[11px] text-[#789396] dark:text-[#8ba7ad] flex items-center gap-1 font-medium">
              <Download size={13} />
              {downloadCount} {downloadCount === 1 ? "download" : "downloads"}
            </span>
          </div>

          <h3 className="mt-4 font-display font-bold text-[16px] text-[#194556] dark:text-[#e8f3f2] leading-snug line-clamp-2">
            {file.title}
          </h3>

          <div className="mt-3 flex flex-wrap items-center gap-3 text-[11px] text-[#718f94] dark:text-[#8ba7ad]">
            {file.academic_year && (
              <span className="flex items-center gap-1">
                <Calendar size={13} />
                {file.academic_year}
              </span>
            )}
            {file.unit && (
              <span className="px-2 py-0.5 rounded-md bg-[#edf5f3] dark:bg-[#1b343c] font-semibold text-[#326a73] dark:text-[#90d3c6]">
                {file.unit}
              </span>
            )}
            <span className="flex items-center gap-1">
              <HardDrive size={13} />
              {formatSize(file.size_bytes)}
            </span>
          </div>
        </div>

        <div className="mt-5 pt-4 border-t border-[#e2ece9] dark:border-[#223940] flex items-center gap-2">
          <button
            type="button"
            onClick={() => setPreviewOpen(true)}
            className="flex-1 inline-flex items-center justify-center gap-1.5 py-2 px-3 rounded-full border border-[#d0e1dd] dark:border-[#2a454d] hover:bg-[#eaf5f2] dark:hover:bg-[#1a333c] text-[11px] font-bold text-[#386773] dark:text-[#a0dbd3] transition-colors"
          >
            <Eye size={14} />
            Preview
          </button>
          <a
            href={`/api/file/${file.id}?download=1`}
            onClick={handleDownloadClick}
            className="flex-1 inline-flex items-center justify-center gap-1.5 py-2 px-3 rounded-full bg-[#145b76] hover:bg-[#0d4d67] dark:bg-[#207c8c] dark:hover:bg-[#2892a4] text-[11px] font-bold text-white transition-colors"
          >
            <Download size={14} />
            Download
          </a>
        </div>
      </div>

      <PreviewModal
        isOpen={previewOpen}
        onClose={() => setPreviewOpen(false)}
        fileId={file.id}
        fileName={file.file_name}
        contentType={file.content_type}
        title={file.title}
      />
    </>
  );
}
