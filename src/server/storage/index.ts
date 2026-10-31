import "server-only";
import { mkdir, unlink, writeFile } from "node:fs/promises";
import path from "node:path";
import { v2 as cloudinary, type UploadApiResponse } from "cloudinary";
import { AppError } from "../errors";
import { randomToken } from "../auth/crypto";

export type StoredImage = { url: string; publicId: string };
type Folder = "events" | "avatars";

const SIGNATURES: { mime: string; ext: string; test: (b: Buffer) => boolean }[] = [
  { mime: "image/jpeg", ext: "jpg", test: (b) => b.length > 3 && b[0] === 0xff && b[1] === 0xd8 && b[2] === 0xff },
  {
    mime: "image/png",
    ext: "png",
    test: (b) => b.length > 8 && b.subarray(0, 8).equals(Buffer.from([0x89, 0x50, 0x4e, 0x47, 0x0d, 0x0a, 0x1a, 0x0a])),
  },
  {
    mime: "image/webp",
    ext: "webp",
    test: (b) => b.length > 12 && b.subarray(0, 4).toString("ascii") === "RIFF" && b.subarray(8, 12).toString("ascii") === "WEBP",
  },
];

/**
 * Validate an uploaded image by its actual bytes (not the browser-supplied type
 * or filename). Only JPEG, PNG and WebP are accepted, so HTML/SVG uploads are impossible.
 */
export async function readImage(file: File, maxBytes: number) {
  if (file.size === 0) throw new AppError("The selected file is empty.");
  if (file.size > maxBytes) {
    const size = Math.round(maxBytes / 1024 / 1024);
    throw new AppError(`Images must be ${size} MB or smaller.`);
  }
  const buffer = Buffer.from(await file.arrayBuffer());
  const sig = SIGNATURES.find((s) => s.test(buffer));
  if (!sig) throw new AppError("Upload a JPG, PNG or WebP image.");
  return { buffer, mime: sig.mime, ext: sig.ext };
}

function provider(): "cloudinary" | "local" {
  const explicit = process.env.STORAGE_PROVIDER;
  if (explicit === "cloudinary" || explicit === "local") return explicit;
  const hasCloudinary = Boolean(process.env.CLOUDINARY_URL || (process.env.CLOUDINARY_CLOUD_NAME && process.env.CLOUDINARY_API_KEY));
  return hasCloudinary ? "cloudinary" : "local";
}

let cloudinaryConfigured = false;
function configureCloudinary() {
  if (cloudinaryConfigured) return;
  if (process.env.CLOUDINARY_URL) {
    cloudinary.config({ secure: true });
  } else {
    cloudinary.config({
      cloud_name: process.env.CLOUDINARY_CLOUD_NAME,
      api_key: process.env.CLOUDINARY_API_KEY,
      api_secret: process.env.CLOUDINARY_API_SECRET,
      secure: true,
    });
  }
  cloudinaryConfigured = true;
}

/** Local uploads live in ./.uploads (git-ignored). Used in development or on hosts with a persistent disk. */
export const localUploadDir = () => path.join(process.cwd(), ".uploads");

export async function uploadImage(file: File, folder: Folder, maxBytes: number): Promise<StoredImage> {
  const { buffer, ext } = await readImage(file, maxBytes);

  if (provider() === "cloudinary") {
    configureCloudinary();
    const result = await new Promise<UploadApiResponse>((resolve, reject) => {
      const stream = cloudinary.uploader.upload_stream(
        {
          folder: `event-koi/${folder}`,
          resource_type: "image",
          allowed_formats: ["jpg", "jpeg", "png", "webp"],
          transformation: [{ width: folder === "avatars" ? 512 : 2000, height: folder === "avatars" ? 512 : 2000, crop: "limit" }],
        },
        (err, res) => (err || !res ? reject(err ?? new Error("Upload failed")) : resolve(res)),
      );
      stream.end(buffer);
    }).catch((err) => {
      console.error("[storage] cloudinary upload failed", err);
      throw new AppError("Image upload failed. Please try again.", "INTERNAL");
    });
    return { url: result.secure_url, publicId: result.public_id };
  }

  if (process.env.NODE_ENV === "production" && process.env.STORAGE_PROVIDER !== "local") {
    throw new AppError("Image uploads are not configured on this server.", "INTERNAL");
  }
  const name = `${randomToken(12)}.${ext}`;
  await mkdir(path.join(process.cwd(), ".uploads", folder), { recursive: true });
  await writeFile(path.join(process.cwd(), ".uploads", folder, name), buffer);
  return { url: `/media/${folder}/${name}`, publicId: `local:${folder}/${name}` };
}

export async function deleteImage(publicId: string | null | undefined): Promise<void> {
  if (!publicId) return;
  try {
    if (publicId.startsWith("local:")) {
      const rel = publicId.slice("local:".length);
      if (!/^(events|avatars)\/[A-Za-z0-9_-]+\.(jpg|png|webp)$/.test(rel)) return;
      await unlink(path.join(process.cwd(), ".uploads", rel));
      return;
    }
    configureCloudinary();
    await cloudinary.uploader.destroy(publicId, { resource_type: "image" });
  } catch (err) {
    console.warn("[storage] could not delete image", publicId, err);
  }
}
