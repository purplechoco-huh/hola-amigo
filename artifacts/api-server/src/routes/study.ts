import { randomUUID } from "node:crypto";
import {
  CreateAdminResourceBody,
  CreateAdminSubjectBody,
  CreateSubmissionBody,
  DeleteAdminResourceParams,
  DeleteAdminSubjectParams,
  GetAdminSubmissionAccessParams,
  GetAdminSubmissionsQueryParams,
  GetResourceAccessParams,
  GetResourcesQueryParams,
  RequestAdminUploadBody,
  RequestSubmissionUploadBody,
  ReviewAdminSubmissionBody,
  ReviewAdminSubmissionParams,
  UpdateAdminDepartmentBody,
  UpdateAdminDepartmentParams,
  UpdateAdminResourceBody,
  UpdateAdminResourceParams,
  UpdateAdminSubjectBody,
  UpdateAdminSubjectParams,
} from "@workspace/api-zod";
import { Router, type IRouter, type Request, type Response } from "express";
import rateLimit from "express-rate-limit";
import {
  isAllowedAdminEmail,
  STUDY_FILES_BUCKET,
  supabaseAdmin,
} from "../lib/supabase";

const router: IRouter = Router();
const uploadLimit = rateLimit({
  windowMs: 60 * 60 * 1000,
  limit: 12,
  standardHeaders: "draft-8",
  legacyHeaders: false,
  message: { error: "Too many upload requests. Please try again later." },
});
const submitLimit = rateLimit({
  windowMs: 60 * 60 * 1000,
  limit: 8,
  standardHeaders: "draft-8",
  legacyHeaders: false,
  message: { error: "Too many submissions. Please try again later." },
});

type AdminHandler = (req: Request, res: Response, email: string) => Promise<void>;

function admin(handler: AdminHandler) {
  return async (req: Request, res: Response): Promise<void> => {
    const email = await authenticateAdmin(req, res);
    if (!email) return;
    try {
      await handler(req, res, email);
    } catch (error) {
      req.log.error(
        { code: getErrorCode(error) },
        "Study Resources admin request failed",
      );
      if (!res.headersSent) {
        res.status(500).json({ error: "The request could not be completed." });
      }
    }
  };
}

async function authenticateAdmin(
  req: Request,
  res: Response,
): Promise<string | null> {
  const authorization = req.get("authorization");
  const token = authorization?.match(/^Bearer\s+(.+)$/i)?.[1];
  if (!token) {
    res.status(401).json({ error: "Admin sign-in is required." });
    return null;
  }

  const { data, error } = await supabaseAdmin.auth.getUser(token);
  if (error || !data.user?.email) {
    res.status(401).json({ error: "Your session has expired. Sign in again." });
    return null;
  }
  if (!isAllowedAdminEmail(data.user.email)) {
    res.status(403).json({ error: "This account is not an administrator." });
    return null;
  }
  return data.user.email;
}

function getErrorCode(error: unknown): string | undefined {
  if (typeof error === "object" && error !== null && "code" in error) {
    const code = (error as { code?: unknown }).code;
    return typeof code === "string" ? code : undefined;
  }
  return undefined;
}

function reportFailure(req: Request, res: Response, error: unknown): void {
  req.log.error({ code: getErrorCode(error) }, "Study Resources data request failed");
  res.status(500).json({ error: "The request could not be completed." });
}

function mapSubject(row: Record<string, unknown>) {
  return {
    id: row.id,
    name: row.name,
    abbreviation: row.abbreviation,
    year_code: row.year_code,
    branch_tag: row.branch_tag ?? null,
    department_id: row.department_id ?? null,
    term_id: row.term_id ?? null,
    semester: row.semester ?? null,
    practical: Boolean(row.practical),
    elective_group: row.elective_group ?? null,
    sort_order: row.sort_order ?? 0,
  };
}

function mapResource(row: Record<string, unknown>) {
  const subject = row.subjects as
    | { name?: string; abbreviation?: string }
    | { name?: string; abbreviation?: string }[]
    | null;
  const related = Array.isArray(subject) ? subject[0] : subject;
  return {
    id: row.id,
    subject_id: row.subject_id,
    subject_name: related?.name ?? "",
    subject_abbreviation: related?.abbreviation ?? "",
    resource_type: row.resource_type,
    exam_category: row.exam_category ?? null,
    title: row.title,
    academic_year: row.academic_year ?? null,
    unit: row.unit ?? null,
    file_name: row.file_name,
    content_type: row.content_type,
    size_bytes: row.size_bytes,
    download_count: row.download_count ?? 0,
    created_at: row.created_at,
  };
}

function mapSubmission(row: Record<string, unknown>) {
  const subject = row.subjects as
    | { name?: string }
    | { name?: string }[]
    | null;
  const related = Array.isArray(subject) ? subject[0] : subject;
  return {
    id: row.id,
    subject_id: row.subject_id,
    subject_name: related?.name ?? "",
    title: row.title,
    academic_year: row.academic_year,
    exam_category: row.exam_category,
    file_name: row.file_name,
    content_type: row.content_type,
    size_bytes: row.size_bytes,
    status: row.status,
    submitter_name: row.submitter_name ?? null,
    submitter_email: row.submitter_email ?? null,
    review_note: row.review_note ?? null,
    created_at: row.created_at,
  };
}

function cleanFileName(name: string): string {
  const base = name.split(/[\\/]/).pop()?.trim() ?? "";
  return base.replace(/[^a-zA-Z0-9._-]/g, "_").slice(0, 180) || "upload";
}

async function createSignedUpload(fileName: string, purpose: "resources" | "submissions") {
  const path = `${purpose}/${randomUUID()}/${cleanFileName(fileName)}`;
  const { data, error } = await supabaseAdmin.storage
    .from(STUDY_FILES_BUCKET)
    .createSignedUploadUrl(path, { upsert: false });
  if (error || !data) throw error ?? new Error("Unable to create signed upload.");
  return {
    signed_url: data.signedUrl,
    token: data.token,
    path: data.path,
    bucket: STUDY_FILES_BUCKET,
  };
}

async function verifyUploadedFile(
  filePath: string,
  expectedBytes: number,
  expectedContentType: string,
  prefix: "resources" | "submissions",
): Promise<boolean> {
  if (
    !filePath.startsWith(`${prefix}/`) ||
    filePath.split("/").length !== 3 ||
    filePath.includes("..")
  ) {
    return false;
  }

  const parts = filePath.split("/");
  const folder = `${parts[0]}/${parts[1]}`;
  const name = parts[2];
  const { data, error } = await supabaseAdmin.storage
    .from(STUDY_FILES_BUCKET)
    .list(folder, { limit: 20, search: name });
  if (error || !data) return false;
  const object = data.find((item) => item.name === name);
  if (!object) return false;
  const metadata = object.metadata as
    | { size?: number | string; mimetype?: string }
    | null
    | undefined;
  if (metadata?.size !== undefined && Number(metadata.size) !== expectedBytes) {
    return false;
  }
  if (
    metadata?.mimetype &&
    metadata.mimetype !== expectedContentType &&
    metadata.mimetype !== "application/octet-stream"
  ) {
    return false;
  }
  return true;
}

function validPaperResource(input: {
  resource_type: string;
  exam_category?: string | null;
  academic_year?: string | null;
}): boolean {
  if (input.resource_type === "question_paper") {
    return (
      (input.exam_category === "UT1" || input.exam_category === "SA") &&
      typeof input.academic_year === "string" &&
      /^[0-9]{4}-[0-9]{2}$/.test(input.academic_year)
    );
  }
  return input.resource_type === "notes" && !input.exam_category;
}

router.get("/catalog", async (req, res) => {
  try {
    const [subjectsResult, departmentsResult, termsResult] = await Promise.all([
      supabaseAdmin
        .from("subjects")
        .select("id,name,abbreviation,year_code,branch_tag,department_id,term_id,semester,practical,elective_group,sort_order")
        .order("sort_order", { ascending: true })
        .order("name", { ascending: true }),
      supabaseAdmin
        .from("departments")
        .select("id,name,slug,live")
        .order("name", { ascending: true }),
      supabaseAdmin
        .from("study_terms")
        .select("id,department_id,year_code,semester")
        .order("year_code", { ascending: true })
        .order("semester", { ascending: true }),
    ]);
    if (subjectsResult.error) throw subjectsResult.error;
    if (departmentsResult.error) throw departmentsResult.error;
    if (termsResult.error) throw termsResult.error;

    const termIds = (termsResult.data ?? []).map((term) => term.id);
    const termSubjectCounts = new Map<string, number>();
    if (termIds.length) {
      const { data: termSubjects, error } = await supabaseAdmin
        .from("subjects")
        .select("term_id")
        .in("term_id", termIds);
      if (error) throw error;
      for (const item of termSubjects ?? []) {
        if (item.term_id) {
          termSubjectCounts.set(
            item.term_id,
            (termSubjectCounts.get(item.term_id) ?? 0) + 1,
          );
        }
      }
    }

    const subjects = (subjectsResult.data ?? []).map((row) =>
      mapSubject(row as Record<string, unknown>),
    );
    res.json({
      first_year_subjects: subjects.filter((subject) => subject.year_code === "first_year"),
      second_year_subjects: subjects.filter((subject) => subject.year_code !== "first_year"),
      departments: departmentsResult.data ?? [],
      terms: (termsResult.data ?? []).map((term) => ({
        ...term,
        subjects_count: termSubjectCounts.get(term.id) ?? 0,
      })),
    });
  } catch (error) {
    reportFailure(req, res, error);
  }
});

router.get("/search", async (req, res) => {
  const query = typeof req.query.q === "string" ? req.query.q.trim().slice(0, 100) : "";
  if (query.length < 1) {
    res.status(400).json({ error: "Enter a search term." });
    return;
  }
  const pattern = `%${query.replace(/[\\%_]/g, "\\$&")}%`;
  try {
    const [subjectNameResult, subjectCodeResult, resourceResult] = await Promise.all([
      supabaseAdmin
        .from("subjects")
        .select("id,name,abbreviation,year_code,branch_tag,department_id,term_id,semester,practical,elective_group,sort_order")
        .ilike("name", pattern)
        .order("sort_order", { ascending: true })
        .limit(12),
      supabaseAdmin
        .from("subjects")
        .select("id,name,abbreviation,year_code,branch_tag,department_id,term_id,semester,practical,elective_group,sort_order")
        .ilike("abbreviation", pattern)
        .order("sort_order", { ascending: true })
        .limit(12),
      supabaseAdmin
        .from("resources")
        .select("id,subject_id,resource_type,exam_category,title,academic_year,unit,file_name,content_type,size_bytes,download_count,created_at,file_path,subjects!inner(name,abbreviation)")
        .eq("is_published", true)
        .ilike("title", pattern)
        .limit(12),
    ]);
    if (subjectNameResult.error) throw subjectNameResult.error;
    if (subjectCodeResult.error) throw subjectCodeResult.error;
    if (resourceResult.error) throw resourceResult.error;
    const subjectsById = new Map<string, Record<string, unknown>>();
    for (const item of [
      ...(subjectNameResult.data ?? []),
      ...(subjectCodeResult.data ?? []),
    ]) {
      subjectsById.set(item.id, item as Record<string, unknown>);
    }
    res.json({
      subjects: [...subjectsById.values()].map((row) =>
        mapSubject(row as Record<string, unknown>),
      ),
      resources: (resourceResult.data ?? []).map((row) =>
        mapResource(row as Record<string, unknown>),
      ),
    });
  } catch (error) {
    reportFailure(req, res, error);
  }
});

router.get("/resources", async (req, res) => {
  const parsed = GetResourcesQueryParams.safeParse(req.query);
  if (!parsed.success) {
    res.status(400).json({ error: "The resource filters are invalid." });
    return;
  }
  try {
    let query = supabaseAdmin
      .from("resources")
      .select("id,subject_id,resource_type,exam_category,title,academic_year,unit,file_name,content_type,size_bytes,download_count,created_at,file_path,subjects!inner(name,abbreviation)")
      .eq("is_published", true)
      .eq("subject_id", parsed.data.subject_id);
    if (parsed.data.resource_type) {
      query = query.eq("resource_type", parsed.data.resource_type);
    }
    if (parsed.data.exam_category) {
      query = query.eq("exam_category", parsed.data.exam_category);
    }
    if (parsed.data.academic_year) {
      query = query.eq("academic_year", parsed.data.academic_year);
    }
    const { data, error } = await query
      .order("academic_year", { ascending: false, nullsFirst: false })
      .order("created_at", { ascending: false });
    if (error) throw error;
    res.json((data ?? []).map((row) => mapResource(row as Record<string, unknown>)));
  } catch (error) {
    reportFailure(req, res, error);
  }
});

router.get("/resources/:id/access/:mode", async (req, res) => {
  const parsed = GetResourceAccessParams.safeParse({
    id: req.params.id,
    mode: req.params.mode,
  });
  if (!parsed.success) {
    res.status(400).json({ error: "The file request is invalid." });
    return;
  }
  try {
    const { id, mode } = parsed.data;
    const { data: resource, error } = await supabaseAdmin
      .from("resources")
      .select("id,file_path,file_name")
      .eq("id", id)
      .eq("is_published", true)
      .maybeSingle();
    if (error) throw error;
    if (!resource) {
      res.status(404).json({ error: "This resource is no longer available." });
      return;
    }

    if (mode === "download") {
      const { error: countError } = await supabaseAdmin.rpc(
        "increment_resource_download",
        { resource_uuid: id },
      );
      if (countError) throw countError;
    }
    const { data: signed, error: signedError } = await supabaseAdmin.storage
      .from(STUDY_FILES_BUCKET)
      .createSignedUrl(resource.file_path, 120, {
        download: mode === "download" ? resource.file_name : false,
      });
    if (signedError || !signed) throw signedError ?? new Error("Signed URL unavailable");
    res.json({ url: signed.signedUrl, expires_in: 120 });
  } catch (error) {
    reportFailure(req, res, error);
  }
});

router.post("/submissions/upload-url", uploadLimit, async (req, res) => {
  const parsed = RequestSubmissionUploadBody.safeParse(req.body);
  if (!parsed.success) {
    res.status(400).json({ error: "Choose a PDF, JPG, or PNG under 20 MB." });
    return;
  }
  try {
    res.json(await createSignedUpload(parsed.data.file_name, "submissions"));
  } catch (error) {
    reportFailure(req, res, error);
  }
});

router.post("/submissions", submitLimit, async (req, res) => {
  const parsed = CreateSubmissionBody.safeParse(req.body);
  if (!parsed.success) {
    res.status(400).json({ error: "Check the paper details and try again." });
    return;
  }
  const input = parsed.data;
  if (
    !validPaperResource({
      resource_type: "question_paper",
      exam_category: input.exam_category,
      academic_year: input.academic_year,
    }) ||
    !input.file_path.startsWith("submissions/")
  ) {
    res.status(400).json({ error: "The paper details or upload are invalid." });
    return;
  }
  try {
    const uploaded = await verifyUploadedFile(
      input.file_path,
      input.size_bytes,
      input.content_type,
      "submissions",
    );
    if (!uploaded) {
      res.status(400).json({ error: "Upload the paper file before submitting." });
      return;
    }
    const { data: subject, error: subjectError } = await supabaseAdmin
      .from("subjects")
      .select("id")
      .eq("id", input.subject_id)
      .maybeSingle();
    if (subjectError) throw subjectError;
    if (!subject) {
      res.status(400).json({ error: "Choose a subject from the catalog." });
      return;
    }
    const { data, error } = await supabaseAdmin
      .from("student_submissions")
      .insert({
        subject_id: input.subject_id,
        title: input.title.trim(),
        academic_year: input.academic_year,
        exam_category: input.exam_category,
        submitter_name: input.submitter_name?.trim() || null,
        submitter_email: input.submitter_email?.trim().toLowerCase() || null,
        file_path: input.file_path,
        file_name: input.file_name,
        content_type: input.content_type,
        size_bytes: input.size_bytes,
        status: "pending",
      })
      .select("id,status")
      .single();
    if (error) throw error;
    res.status(201).json(data);
  } catch (error) {
    reportFailure(req, res, error);
  }
});

router.get(
  "/admin/session",
  admin(async (_req, res, email) => {
    res.json({ email });
  }),
);

router.get(
  "/admin/overview",
  admin(async (_req, res) => {
    const [resources, submissions, subjects, departments] = await Promise.all([
      supabaseAdmin.from("resources").select("download_count", { count: "exact" }),
      supabaseAdmin.from("student_submissions").select("id", { count: "exact", head: true }).eq("status", "pending"),
      supabaseAdmin.from("subjects").select("id", { count: "exact", head: true }),
      supabaseAdmin.from("departments").select("id", { count: "exact", head: true }).eq("live", true),
    ]);
    if (resources.error) throw resources.error;
    if (submissions.error) throw submissions.error;
    if (subjects.error) throw subjects.error;
    if (departments.error) throw departments.error;
    res.json({
      resource_count: resources.count ?? 0,
      pending_submissions: submissions.count ?? 0,
      total_downloads: (resources.data ?? []).reduce(
        (total, item) => total + Number(item.download_count ?? 0),
        0,
      ),
      subject_count: subjects.count ?? 0,
      live_departments: departments.count ?? 0,
    });
  }),
);

router.get(
  "/admin/resources",
  admin(async (_req, res) => {
    const { data, error } = await supabaseAdmin
      .from("resources")
      .select("id,subject_id,resource_type,exam_category,title,academic_year,unit,file_name,content_type,size_bytes,download_count,created_at,file_path,subjects!inner(name,abbreviation)")
      .order("created_at", { ascending: false });
    if (error) throw error;
    res.json((data ?? []).map((row) => mapResource(row as Record<string, unknown>)));
  }),
);

router.post("/admin/uploads/request-url", uploadLimit, admin(async (req, res) => {
  const parsed = RequestAdminUploadBody.safeParse(req.body);
  if (!parsed.success) {
    res.status(400).json({ error: "Choose a PDF, JPG, or PNG under 20 MB." });
    return;
  }
  res.json(await createSignedUpload(parsed.data.file_name, "resources"));
}));

router.post(
  "/admin/resources",
  admin(async (req, res) => {
    const parsed = CreateAdminResourceBody.safeParse(req.body);
    if (!parsed.success) {
      res.status(400).json({ error: "Check the resource details and try again." });
      return;
    }
    const input = parsed.data;
    if (
      !validPaperResource({
        resource_type: input.resource_type,
        exam_category: input.exam_category,
        academic_year: input.academic_year,
      }) ||
      !input.file_path.startsWith("resources/")
    ) {
      res.status(400).json({ error: "The resource details or file are invalid." });
      return;
    }
    const uploaded = await verifyUploadedFile(
      input.file_path,
      input.size_bytes,
      input.content_type,
      "resources",
    );
    if (!uploaded) {
      res.status(400).json({ error: "Upload the resource file before saving." });
      return;
    }
    const { data, error } = await supabaseAdmin
      .from("resources")
      .insert({
        subject_id: input.subject_id,
        resource_type: input.resource_type,
        title: input.title.trim(),
        academic_year: input.academic_year || null,
        exam_category: input.exam_category || null,
        unit: input.unit?.trim() || null,
        file_path: input.file_path,
        file_name: input.file_name,
        content_type: input.content_type,
        size_bytes: input.size_bytes,
        is_published: true,
      })
      .select("id,subject_id,resource_type,exam_category,title,academic_year,unit,file_name,content_type,size_bytes,download_count,created_at,file_path,subjects!inner(name,abbreviation)")
      .single();
    if (error) throw error;
    res.status(201).json(mapResource(data as Record<string, unknown>));
  }),
);

router.patch(
  "/admin/resources/:id",
  admin(async (req, res) => {
    const params = UpdateAdminResourceParams.safeParse(req.params);
    const body = UpdateAdminResourceBody.safeParse(req.body);
    if (!params.success || !body.success) {
      res.status(400).json({ error: "The resource update is invalid." });
      return;
    }
    const { data: existing, error: existingError } = await supabaseAdmin
      .from("resources")
      .select("resource_type")
      .eq("id", params.data.id)
      .maybeSingle();
    if (existingError) throw existingError;
    if (!existing) {
      res.status(404).json({ error: "Resource not found." });
      return;
    }
    const nextType = existing.resource_type;
    const nextCategory =
      body.data.exam_category === undefined
        ? undefined
        : body.data.exam_category;
    if (
      nextType === "question_paper" &&
      nextCategory === null
    ) {
      res.status(400).json({ error: "Question papers need UT1 or SA." });
      return;
    }
    const { data, error } = await supabaseAdmin
      .from("resources")
      .update({ ...body.data, updated_at: new Date().toISOString() })
      .eq("id", params.data.id)
      .select("id,subject_id,resource_type,exam_category,title,academic_year,unit,file_name,content_type,size_bytes,download_count,created_at,file_path,subjects!inner(name,abbreviation)")
      .single();
    if (error) throw error;
    res.json(mapResource(data as Record<string, unknown>));
  }),
);

router.delete(
  "/admin/resources/:id",
  admin(async (req, res) => {
    const parsed = DeleteAdminResourceParams.safeParse(req.params);
    if (!parsed.success) {
      res.status(400).json({ error: "The resource identifier is invalid." });
      return;
    }
    const { data: resource, error: lookupError } = await supabaseAdmin
      .from("resources")
      .select("file_path")
      .eq("id", parsed.data.id)
      .maybeSingle();
    if (lookupError) throw lookupError;
    if (!resource) {
      res.status(404).json({ error: "Resource not found." });
      return;
    }
    const { error } = await supabaseAdmin
      .from("resources")
      .delete()
      .eq("id", parsed.data.id);
    if (error) throw error;
    const { error: storageError } = await supabaseAdmin.storage
      .from(STUDY_FILES_BUCKET)
      .remove([resource.file_path]);
    if (storageError) {
      req.log.warn({ code: storageError.name }, "Resource file cleanup failed");
    }
    res.status(204).end();
  }),
);

router.get(
  "/admin/submissions",
  admin(async (req, res) => {
    const parsed = GetAdminSubmissionsQueryParams.safeParse(req.query);
    if (!parsed.success) {
      res.status(400).json({ error: "The submission filter is invalid." });
      return;
    }
    let query = supabaseAdmin
      .from("student_submissions")
      .select("id,subject_id,title,academic_year,exam_category,file_name,content_type,size_bytes,status,submitter_name,submitter_email,review_note,created_at,subjects!inner(name)")
      .order("created_at", { ascending: false });
    if (parsed.data.status) query = query.eq("status", parsed.data.status);
    const { data, error } = await query;
    if (error) throw error;
    res.json((data ?? []).map((row) => mapSubmission(row as Record<string, unknown>)));
  }),
);

router.get(
  "/admin/submissions/:id/access",
  admin(async (req, res) => {
    const parsed = GetAdminSubmissionAccessParams.safeParse(req.params);
    if (!parsed.success) {
      res.status(400).json({ error: "The submission identifier is invalid." });
      return;
    }
    const { data: submission, error } = await supabaseAdmin
      .from("student_submissions")
      .select("file_path")
      .eq("id", parsed.data.id)
      .maybeSingle();
    if (error) throw error;
    if (!submission) {
      res.status(404).json({ error: "Submission not found." });
      return;
    }
    const { data: signed, error: signedError } = await supabaseAdmin.storage
      .from(STUDY_FILES_BUCKET)
      .createSignedUrl(submission.file_path, 120);
    if (signedError || !signed) throw signedError ?? new Error("Signed URL unavailable");
    res.json({ url: signed.signedUrl, expires_in: 120 });
  }),
);

router.patch(
  "/admin/submissions/:id/review",
  admin(async (req, res) => {
    const params = ReviewAdminSubmissionParams.safeParse(req.params);
    const body = ReviewAdminSubmissionBody.safeParse(req.body);
    if (!params.success || !body.success) {
      res.status(400).json({ error: "The review decision is invalid." });
      return;
    }
    const { error: reviewError } = await supabaseAdmin.rpc(
      "review_study_submission",
      {
        submission_uuid: params.data.id,
        decision: body.data.decision,
        note: body.data.review_note?.trim() || null,
      },
    );
    if (reviewError) {
      if (reviewError.message.includes("Pending submission not found")) {
        res.status(409).json({ error: "This submission has already been reviewed." });
        return;
      }
      throw reviewError;
    }
    const { data, error } = await supabaseAdmin
      .from("student_submissions")
      .select("id,subject_id,title,academic_year,exam_category,file_name,content_type,size_bytes,status,submitter_name,submitter_email,review_note,created_at,subjects!inner(name)")
      .eq("id", params.data.id)
      .single();
    if (error) throw error;
    res.json(mapSubmission(data as Record<string, unknown>));
  }),
);

router.post(
  "/admin/subjects",
  admin(async (req, res) => {
    const parsed = CreateAdminSubjectBody.safeParse(req.body);
    if (!parsed.success) {
      res.status(400).json({ error: "Check the subject details and try again." });
      return;
    }
    const input = parsed.data;
    if (
      (input.year_code === "first_year" && (input.term_id || input.semester)) ||
      (input.year_code !== "first_year" && (!input.term_id || !input.semester || !input.department_id))
    ) {
      res.status(400).json({ error: "Choose a matching year, department, and semester." });
      return;
    }
    const { data, error } = await supabaseAdmin
      .from("subjects")
      .insert(input)
      .select("id,name,abbreviation,year_code,branch_tag,department_id,term_id,semester,practical,elective_group,sort_order")
      .single();
    if (error) throw error;
    res.status(201).json(mapSubject(data as Record<string, unknown>));
  }),
);

router.patch(
  "/admin/subjects/:id",
  admin(async (req, res) => {
    const params = UpdateAdminSubjectParams.safeParse(req.params);
    const body = UpdateAdminSubjectBody.safeParse(req.body);
    if (!params.success || !body.success) {
      res.status(400).json({ error: "The subject update is invalid." });
      return;
    }
    const { data, error } = await supabaseAdmin
      .from("subjects")
      .update(body.data)
      .eq("id", params.data.id)
      .select("id,name,abbreviation,year_code,branch_tag,department_id,term_id,semester,practical,elective_group,sort_order")
      .maybeSingle();
    if (error) throw error;
    if (!data) {
      res.status(404).json({ error: "Subject not found." });
      return;
    }
    res.json(mapSubject(data as Record<string, unknown>));
  }),
);

router.delete(
  "/admin/subjects/:id",
  admin(async (req, res) => {
    const parsed = DeleteAdminSubjectParams.safeParse(req.params);
    if (!parsed.success) {
      res.status(400).json({ error: "The subject identifier is invalid." });
      return;
    }
    const [resources, submissions] = await Promise.all([
      supabaseAdmin.from("resources").select("id", { count: "exact", head: true }).eq("subject_id", parsed.data.id),
      supabaseAdmin.from("student_submissions").select("id", { count: "exact", head: true }).eq("subject_id", parsed.data.id),
    ]);
    if (resources.error) throw resources.error;
    if (submissions.error) throw submissions.error;
    if ((resources.count ?? 0) > 0 || (submissions.count ?? 0) > 0) {
      res.status(409).json({ error: "Move or remove this subject’s resources and submissions before deleting it." });
      return;
    }
    const { error } = await supabaseAdmin
      .from("subjects")
      .delete()
      .eq("id", parsed.data.id);
    if (error) throw error;
    res.status(204).end();
  }),
);

router.patch(
  "/admin/departments/:id",
  admin(async (req, res) => {
    const params = UpdateAdminDepartmentParams.safeParse(req.params);
    const body = UpdateAdminDepartmentBody.safeParse(req.body);
    if (!params.success || !body.success) {
      res.status(400).json({ error: "The department update is invalid." });
      return;
    }
    const { data, error } = await supabaseAdmin
      .from("departments")
      .update({ live: body.data.live })
      .eq("id", params.data.id)
      .select("id,name,slug,live")
      .maybeSingle();
    if (error) throw error;
    if (!data) {
      res.status(404).json({ error: "Department not found." });
      return;
    }
    res.json(data);
  }),
);

export default router;
