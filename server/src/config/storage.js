import os from 'os';
import fs from 'fs/promises';
import path from 'path';
import { v2 as cloudinary } from 'cloudinary';
import env, { isCloudinaryConfigured } from './env.js';

export const UPLOADS_DIR = process.env.VERCEL
  ? path.join(os.tmpdir(), 'sahulat-uploads')
  : path.resolve(process.cwd(), 'uploads');

if (isCloudinaryConfigured) {
  cloudinary.config({
    cloud_name: env.cloudinary.cloudName,
    api_key: env.cloudinary.apiKey,
    api_secret: env.cloudinary.apiSecret,
  });
}

/**
 * Persist uploaded Multer files to Cloudinary if configured, otherwise keep local /uploads URLs.
 * @param {Array} files - Multer file objects
 * @param {Array<string>} docTypes - Document labels aligned by index
 */
export async function persistProviderDocuments(files = [], docTypes = []) {
  const results = [];

  for (let i = 0; i < files.length; i += 1) {
    const file = files[i];
    const docType = docTypes[i] || 'Verification Document';

    if (isCloudinaryConfigured) {
      const uploaded = await cloudinary.uploader.upload(file.path, {
        folder: 'sahulat/provider-docs',
        resource_type: 'auto',
      });
      await fs.unlink(file.path).catch(() => {});

      results.push({
        docType,
        originalName: file.originalname,
        fileUrl: uploaded.secure_url,
        storageProvider: 'cloudinary',
        publicId: uploaded.public_id,
        uploadedAt: new Date(),
      });
    } else {
      results.push({
        docType,
        originalName: file.originalname,
        fileUrl: `/uploads/${file.filename}`,
        storageProvider: 'local',
        publicId: file.filename,
        uploadedAt: new Date(),
      });
    }
  }

  return results;
}
