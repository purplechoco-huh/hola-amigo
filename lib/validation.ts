export const MAX_FILE_SIZE = 20 * 1024 * 1024; // 20 MB

export const ALLOWED_MIME_TYPES = [
  "application/pdf",
  "image/jpeg",
  "image/png",
] as const;

export type AllowedMimeType = typeof ALLOWED_MIME_TYPES[number];

export function sanitizeFileName(name: string): string {
  const base = name.split(/[\\/]/).pop()?.trim() ?? "";
  const cleaned = base.replace(/[^a-zA-Z0-9._-]/g, "_").slice(0, 180);
  return cleaned || "file";
}

/**
 * Checks magic bytes of a buffer to confirm it matches the claimed MIME type.
 * Prevents disguised executable / malicious file uploads.
 */
export function checkMagicBytes(buffer: Uint8Array, mimeType: string): boolean {
  if (buffer.length < 4) return false;

  if (mimeType === "application/pdf") {
    // PDF magic bytes: '%PDF-' -> 0x25, 0x50, 0x44, 0x46, 0x2D
    return (
      buffer[0] === 0x25 &&
      buffer[1] === 0x50 &&
      buffer[2] === 0x44 &&
      buffer[3] === 0x46
    );
  }

  if (mimeType === "image/jpeg") {
    // JPEG magic bytes: 0xFF, 0xD8, 0xFF
    return (
      buffer[0] === 0xff &&
      buffer[1] === 0xd8 &&
      buffer[2] === 0xff
    );
  }

  if (mimeType === "image/png") {
    // PNG magic bytes: 0x89, 0x50, 0x4E, 0x47
    return (
      buffer[0] === 0x89 &&
      buffer[1] === 0x50 &&
      buffer[2] === 0x4e &&
      buffer[3] === 0x47
    );
  }

  return false;
}

/**
 * Verifies Cloudflare Turnstile token server-side
 */
export async function verifyTurnstileToken(token: string | null | undefined, ip?: string): Promise<boolean> {
  const secretKey = process.env.TURNSTILE_SECRET_KEY;
  if (!secretKey) {
    // If Turnstile secret is not configured (e.g. initial dev), pass with warning
    return true;
  }

  if (!token) {
    return false;
  }

  try {
    const formData = new URLSearchParams();
    formData.append("secret", secretKey);
    formData.append("response", token);
    if (ip) {
      formData.append("remoteip", ip);
    }

    const response = await fetch("https://challenges.cloudflare.com/turnstile/v0/siteverify", {
      method: "POST",
      body: formData,
    });

    const data = await response.json();
    return Boolean(data.success);
  } catch (error) {
    console.error("Turnstile verification error:", error);
    return false;
  }
}
