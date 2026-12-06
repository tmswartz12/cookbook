import { v2 as cloudinary } from "cloudinary";
import type { CloudImage, CloudinarySignResponse } from "@shared/types";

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
