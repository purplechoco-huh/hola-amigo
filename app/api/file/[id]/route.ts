import { NextRequest, NextResponse } from "next/server";
import { getSupabaseAdmin, PUBLIC_FILES_BUCKET } from "@/lib/supabase/admin";
import { checkRateLimit } from "@/lib/rate-limit";

export const dynamic = "force-dynamic";

export async function GET(
  request: NextRequest,
  { params }: { params: { id: string } }
) {
  const ip = request.ip || request.headers.get("x-forwarded-for")?.split(",")[0] || "127.0.0.1";
  const rate = checkRateLimit(ip, "file-download", 100, 60); // 100 file requests per minute
  if (!rate.success) {
    return new NextResponse("Too many requests. Please try again later.", { status: 429 });
  }

  const { id } = params;
  if (!id || !/^[0-9a-fA-F-]{36}$/.test(id)) {
    return new NextResponse("File not found", {
      status: 404,
      headers: { "X-Robots-Tag": "noindex, nofollow" },
    });
  }

  const searchParams = request.nextUrl.searchParams;
  const isDownload = searchParams.get("download") === "1";

  try {
    const admin = getSupabaseAdmin();

    // 1. Fetch file record from database
    const { data: fileRecord, error: fileError } = await admin
      .from("files")
      .select("id, title, file_path, file_name, content_type, size_bytes, is_published")
      .eq("id", id)
      .eq("is_published", true)
      .maybeSingle();

    if (fileError || !fileRecord) {
      return new NextResponse("File not found", {
        status: 404,
        headers: { "X-Robots-Tag": "noindex, nofollow" },
      });
    }

    // 2. Increment download count if download=1
    if (isDownload) {
      await admin.rpc("increment_file_download", { file_uuid: id });
    }

    // 3. Download file stream from private bucket
    const { data: fileData, error: storageError } = await admin.storage
      .from(PUBLIC_FILES_BUCKET)
      .download(fileRecord.file_path);

    if (storageError || !fileData) {
      console.error("Storage download error:", storageError);
      return new NextResponse("File not found", {
        status: 404,
        headers: { "X-Robots-Tag": "noindex, nofollow" },
      });
    }

    const arrayBuffer = await fileData.arrayBuffer();
    const ext = fileRecord.file_name?.includes(".")
      ? fileRecord.file_name.split(".").pop()?.toLowerCase() || "pdf"
      : "pdf";

    // Clean neutral filename derived from the document's published title
    const cleanTitle = (fileRecord.title || "document")
      .replace(/[^\w\s-]/g, "")
      .trim()
      .replace(/\s+/g, "_")
      .slice(0, 60) || "document";

    const safeFileName = `${cleanTitle}.${ext}`;

    const disposition = isDownload
      ? `attachment; filename="${safeFileName}"; filename*=UTF-8''${encodeURIComponent(safeFileName)}`
      : `inline; filename="${safeFileName}"; filename*=UTF-8''${encodeURIComponent(safeFileName)}`;

    return new NextResponse(arrayBuffer, {
      status: 200,
      headers: {
        "Content-Type": fileRecord.content_type || "application/octet-stream",
        "Content-Disposition": disposition,
        "Content-Length": String(fileRecord.size_bytes),
        "Cache-Control": "public, max-age=3600, s-maxage=86400, stale-while-revalidate=86400",
        "X-Robots-Tag": "noindex, nofollow",
      },
    });
  } catch (error) {
    console.error("Error serving file:", error);
    return new NextResponse("File not found", {
      status: 404,
      headers: { "X-Robots-Tag": "noindex, nofollow" },
    });
  }
}
