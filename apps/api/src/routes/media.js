/**
 * POST /media/upload
 * Upload an image (base64) → saves to /var/www/cpi/images/
 * Returns { url: '/images/<filename>' }
 *
 * Reserved for SuperAdmin users only.
 */

import express from 'express';
import fs from 'fs/promises';
import path from 'path';
import { requireAuth, requireAdmin } from '../middleware/auth.js';

const router = express.Router();

/* Directory where static images are served by nginx */
const IMAGES_DIR = '/var/www/cpi/images';

/* Allowed MIME → extension */
const ALLOWED = {
  'image/jpeg': '.jpg',
  'image/jpg':  '.jpg',
  'image/png':  '.png',
  'image/webp': '.webp',
  'image/gif':  '.gif',
};

/* Ensure /var/www/cpi/images exists */
async function ensureDir() {
  try { await fs.mkdir(IMAGES_DIR, { recursive: true }); } catch (_) {}
}

/* ── POST /media/upload ──────────────────────────────────────────── */
router.post('/upload', requireAuth, requireAdmin, async (req, res) => {
  try {
    const { fileBase64, mimeType, fileName } = req.body;

    if (!fileBase64 || !mimeType) {
      return res.status(400).json({ error: 'fileBase64 and mimeType are required' });
    }

    const ext = ALLOWED[mimeType.toLowerCase()];
    if (!ext) {
      return res.status(400).json({ error: `Unsupported file type: ${mimeType}. Allowed: JPEG, PNG, WebP, GIF` });
    }

    /* Build safe filename */
    const baseName = fileName
      ? path.basename(fileName, path.extname(fileName))
          .replace(/[^a-zA-Z0-9_-]/g, '-')
          .substring(0, 80)
      : 'upload';

    const timestamp = Date.now();
    const filename  = `${baseName}-${timestamp}${ext}`;
    const filePath  = path.join(IMAGES_DIR, filename);

    /* Decode and write */
    const buffer = Buffer.from(fileBase64, 'base64');

    /* Sanity size check: max 10 MB */
    if (buffer.length > 10 * 1024 * 1024) {
      return res.status(413).json({ error: 'File too large (max 10 MB)' });
    }

    await ensureDir();
    await fs.writeFile(filePath, buffer);

    const url = `/images/${filename}`;
    res.json({ success: true, url, filename });
  } catch (err) {
    console.error('[media/upload]', err);
    res.status(500).json({ error: 'Upload failed', details: err.message });
  }
});

export default router;
