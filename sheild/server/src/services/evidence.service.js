import crypto from "crypto";
import fs from "fs/promises";
import path from "path";
import { fileURLToPath } from "url";
import cloudinary from "../config/cloudinary.js";
import { query } from "../config/db.js";

const UPLOADS_ROOT = path.join(path.dirname(fileURLToPath(import.meta.url)), "../../uploads/evidence");

function publicBaseUrl() {
  const fromEnv = process.env.API_URL?.replace(/\/api\/?$/, "");
  if (fromEnv) return fromEnv;
  const port = process.env.PORT || 5000;
  return `http://localhost:${port}`;
}

export function hashEvidence(buffer) {
  return crypto.createHash("sha256").update(buffer).digest("hex");
}

async function saveLocal(buffer, type, sosId) {
  const dir = path.join(UPLOADS_ROOT, sosId);
  await fs.mkdir(dir, { recursive: true });

  const ext = type === "audio" ? "webm" : type === "video" ? "mp4" : "jpg";
  const filename = `${type}_${Date.now()}.${ext}`;
  await fs.writeFile(path.join(dir, filename), buffer);

  const url = `/uploads/evidence/${sosId}/${filename}`;
  return { url: `${publicBaseUrl()}${url}`, localPath: url, filename };
}

export async function uploadMedia(buffer, type, sosId, metadata = {}) {
  const hasCloudinary =
    process.env.CLOUDINARY_NAME &&
    process.env.CLOUDINARY_API_KEY &&
    process.env.CLOUDINARY_API_SECRET &&
    !process.env.CLOUDINARY_NAME.includes("demo");

  if (hasCloudinary) {
    try {
      const resourceType = type === "audio" || type === "video" ? "video" : "image";
      const uploadResult = await new Promise((resolve, reject) => {
        const uploadStream = cloudinary.uploader.upload_stream(
          {
            resource_type: resourceType,
            folder: `sheild/evidence/${sosId}`,
            public_id: `${type}_${Date.now()}`,
            tags: ["evidence", "sos", sosId],
            context: metadata,
            timeout: 60000,
          },
          (error, result) => (error ? reject(error) : resolve(result))
        );
        uploadStream.end(buffer);
      });

      return {
        url: uploadResult.secure_url,
        cloudinaryId: uploadResult.public_id,
        version: uploadResult.version,
        bytes: uploadResult.bytes,
        storage: "cloudinary",
      };
    } catch (e) {
      console.warn("Cloudinary upload failed, using local storage:", e.message);
    }
  }

  const local = await saveLocal(buffer, type, sosId);
  return {
    url: local.url,
    localPath: local.localPath,
    cloudinaryId: null,
    storage: "local",
  };
}

export async function getEvidence(evidenceId) {
  const { rows } = await query(`SELECT * FROM evidence WHERE id = $1`, [evidenceId]);
  return rows[0] || null;
}

export async function verifyEvidence(evidenceId, originalBuffer) {
  const evidence = await getEvidence(evidenceId);
  if (!evidence) return false;
  return hashEvidence(originalBuffer) === evidence.sha256_hash;
}

export default { hashEvidence, uploadMedia, getEvidence, verifyEvidence };
