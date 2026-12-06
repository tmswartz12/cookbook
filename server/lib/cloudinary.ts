import { v2 as cloudinary } from "cloudinary";
import type { CloudImage, CloudinarySignResponse } from "@shared/types";
import { BRAND_BADGE_ID } from "@shared/share";

let configured = false;

function ensureConfigured() {
  if (configured) return;
  cloudinary.config({
    cloud_name: process.env.CLOUDINARY_CLOUD_NAME,
    api_key: process.env.CLOUDINARY_API_KEY,
    api_secret: process.env.CLOUDINARY_API_SECRET,
    secure: true,
  });
  configured = true;
}

export const UPLOAD_FOLDER = "cookbook/recipes";

/**
 * Build signed params for a direct browser → Cloudinary upload. The browser
 * sends exactly the signed params (folder + timestamp) so the signature matches.
 */
export function signUpload(): CloudinarySignResponse {
  ensureConfigured();
  const cloudName = process.env.CLOUDINARY_CLOUD_NAME;
  const apiKey = process.env.CLOUDINARY_API_KEY;
  const apiSecret = process.env.CLOUDINARY_API_SECRET;
  if (!cloudName || !apiKey || !apiSecret) {
    throw new Error("Cloudinary is not configured.");
  }

  const timestamp = Math.round(Date.now() / 1000);
  const signature = cloudinary.utils.api_sign_request(
    { timestamp, folder: UPLOAD_FOLDER },
    apiSecret,
  );

  return { signature, timestamp, apiKey, cloudName, folder: UPLOAD_FOLDER };
}

/** Delete an image by public_id (used when a recipe is deleted). */
export async function destroyImage(publicId: string): Promise<void> {
  if (!publicId) return;
  ensureConfigured();
  try {
    await cloudinary.uploader.destroy(publicId);
  } catch (err) {
    // Don't fail the whole delete if one asset is already gone.
    console.warn(`Cloudinary destroy failed for ${publicId}:`, err);
  }
}

/**
 * Have Cloudinary fetch a public image URL into the recipes folder (the
 * connector's add_photo). Cloudinary does the download, so nothing large
 * passes through the function; non-images are rejected by resource_type.
 */
export async function uploadFromUrl(imageUrl: string): Promise<CloudImage> {
  const parsed = new URL(imageUrl);
  if (parsed.protocol !== "https:" && parsed.protocol !== "http:") {
    throw new Error("Only http(s) image links can be added.");
  }
  ensureConfigured();
  const result = await cloudinary.uploader.upload(imageUrl, {
    folder: UPLOAD_FOLDER,
    resource_type: "image",
  });
  return {
    url: result.secure_url,
    publicId: result.public_id,
    width: result.width,
    height: result.height,
  };
}

let badgeReady: Promise<boolean> | null = null;

/**
 * Make sure our logo badge exists in Cloudinary, so recipe share cards can
 * overlay it (OG_IMAGE_BRANDED). Uploads `${origin}/og-badge.png` once under a
 * fixed public_id; overwrite:false makes repeat calls a cheap no-op. Resolves
 * false (and retries on a later call) if Cloudinary isn't configured or the
 * upload fails or is slow, so callers fall back to the plain photo.
 */
export function ensureBrandBadge(origin: string): Promise<boolean> {
  if (badgeReady) return badgeReady;
  if (!process.env.CLOUDINARY_CLOUD_NAME || !process.env.CLOUDINARY_API_SECRET) {
    return Promise.resolve(false);
  }
  ensureConfigured();
  const upload = cloudinary.uploader
    .upload(`${origin.replace(/\/$/, "")}/og-badge.png`, {
      public_id: BRAND_BADGE_ID,
      resource_type: "image",
      overwrite: false,
    })
    .then(() => true);
  const timeout = new Promise<boolean>((resolve) => setTimeout(() => resolve(false), 4000));
  badgeReady = Promise.race([upload, timeout]).catch((err) => {
    console.warn("Brand badge upload failed:", err);
    return false;
  });
  badgeReady.then((ok) => {
    if (!ok) badgeReady = null;
  });
  return badgeReady;
}
