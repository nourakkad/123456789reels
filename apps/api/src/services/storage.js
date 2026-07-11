import fs from 'fs';
import path from 'path';
import { fileURLToPath } from 'url';
import { S3Client, PutObjectCommand, GetObjectCommand, DeleteObjectCommand } from '@aws-sdk/client-s3';
import { getSignedUrl } from '@aws-sdk/s3-request-presigner';

const __dirname = path.dirname(fileURLToPath(import.meta.url));
const uploadDir = process.env.UPLOAD_DIR || path.join(__dirname, '../../uploads');
const publicApiUrl = process.env.PUBLIC_API_URL || 'http://localhost:4000';
const S3_PREFIX = 's3:';
const SIGNED_URL_TTL_SECONDS = 7 * 24 * 60 * 60;
const STORED_FOLDERS = ['videos', 'thumbnails', 'avatars'];

export function useS3() {
  return Boolean(process.env.S3_BUCKET && process.env.S3_ACCESS_KEY && process.env.S3_SECRET_KEY);
}

let s3Client = null;

function getS3Client() {
  if (!s3Client) {
    s3Client = new S3Client({
      region: process.env.S3_REGION || 'us-east-1',
      endpoint: process.env.S3_ENDPOINT || undefined,
      forcePathStyle: Boolean(process.env.S3_ENDPOINT),
      credentials: {
        accessKeyId: process.env.S3_ACCESS_KEY,
        secretAccessKey: process.env.S3_SECRET_KEY,
      },
    });
  }
  return s3Client;
}

function contentTypeForFile(file, folder) {
  if (file.mimetype && file.mimetype !== 'application/octet-stream') return file.mimetype;

  const ext = path.extname(file.originalname || '').toLowerCase();
  const map = {
    '.mp4': 'video/mp4',
    '.mov': 'video/quicktime',
    '.m4v': 'video/x-m4v',
    '.webm': 'video/webm',
    '.avi': 'video/x-msvideo',
    '.mkv': 'video/x-matroska',
    '.3gp': 'video/3gpp',
    '.jpg': 'image/jpeg',
    '.jpeg': 'image/jpeg',
    '.png': 'image/png',
    '.webp': 'image/webp',
    '.gif': 'image/gif',
    '.heic': 'image/heic',
    '.heif': 'image/heif',
  };

  if (map[ext]) return map[ext];
  return folder === 'videos' ? 'video/mp4' : 'application/octet-stream';
}

function cleanupTempFile(file) {
  if (!file?.path) return;
  fs.unlink(file.path, () => {});
}

async function moveFileToPath(src, dest) {
  try {
    await fs.promises.rename(src, dest);
  } catch (error) {
    if (error?.code !== 'EXDEV') throw error;
    await fs.promises.copyFile(src, dest);
    await fs.promises.unlink(src);
  }
}

function readFileBody(file) {
  if (file.path) return fs.createReadStream(file.path);
  return file.buffer;
}

function isDevHost(hostname) {
  return hostname === 'localhost'
    || hostname === '127.0.0.1'
    || hostname.startsWith('192.168.')
    || hostname.startsWith('10.')
    || /^172\.(1[6-9]|2\d|3[01])\./.test(hostname);
}

export function ensureUploadDir() {
  if (!useS3() && !fs.existsSync(uploadDir)) {
    fs.mkdirSync(uploadDir, { recursive: true });
  }
}

export async function storeFile(file, folder = 'videos') {
  const ext = path.extname(file.originalname) || (folder === 'videos' ? '.mp4' : '.bin');
  const key = `${folder}/${Date.now()}-${Math.random().toString(36).slice(2)}${ext}`;

  try {
    if (useS3()) {
      const client = getS3Client();
      await client.send(new PutObjectCommand({
        Bucket: process.env.S3_BUCKET,
        Key: key,
        Body: readFileBody(file),
        ContentType: contentTypeForFile(file, folder),
      }));
      return { key, url: `${S3_PREFIX}${key}` };
    }

    const folderPath = path.join(uploadDir, folder);
    if (!fs.existsSync(folderPath)) fs.mkdirSync(folderPath, { recursive: true });
    const filename = path.basename(key);
    const fullPath = path.join(folderPath, filename);

    if (file.path) {
      await moveFileToPath(file.path, fullPath);
      file.path = null;
    } else {
      await fs.promises.writeFile(fullPath, file.buffer);
    }

    return {
      key,
      url: `/uploads/${folder}/${filename}`,
    };
  } finally {
    cleanupTempFile(file);
  }
}

export function tryExtractS3KeyFromUrl(url) {
  try {
    const parsed = new URL(url);
    if (!parsed.search.includes('X-Amz-Signature=')) return null;

    const pathname = decodeURIComponent(parsed.pathname.replace(/^\//, ''));
    for (const folder of STORED_FOLDERS) {
      const marker = `${folder}/`;
      const idx = pathname.indexOf(marker);
      if (idx !== -1) return pathname.slice(idx);
    }

    const parts = pathname.split('/').filter(Boolean);
    const folderIdx = parts.findIndex((part) => STORED_FOLDERS.includes(part));
    if (folderIdx !== -1) return parts.slice(folderIdx).join('/');
  } catch {
    return null;
  }
  return null;
}

export function parseStoredReference(url) {
  if (!url) return null;

  if (url.startsWith(S3_PREFIX)) {
    return { type: 's3', key: url.slice(S3_PREFIX.length) };
  }

  if (url.startsWith('/uploads/')) {
    return { type: 'local', key: url.slice('/uploads/'.length) };
  }

  if (url.startsWith('http://') || url.startsWith('https://')) {
    if (url.includes('X-Amz-Signature=')) {
      const key = tryExtractS3KeyFromUrl(url);
      if (key) return { type: 's3', key };
    }
    return null;
  }

  return null;
}

export async function deleteStoredFile(url) {
  const ref = parseStoredReference(url);
  if (!ref) return;

  try {
    if (ref.type === 's3' && useS3()) {
      const client = getS3Client();
      await client.send(new DeleteObjectCommand({
        Bucket: process.env.S3_BUCKET,
        Key: ref.key,
      }));
      return;
    }

    if (ref.type === 'local') {
      const fullPath = path.join(uploadDir, ref.key);
      await fs.promises.unlink(fullPath);
    }
  } catch {
    // Best-effort cleanup — ignore missing files or permission errors.
  }
}

export async function deleteProductMedia(product) {
  if (!product) return;
  await Promise.all([
    deleteStoredFile(product.videoUrl),
    product.thumbnailUrl ? deleteStoredFile(product.thumbnailUrl) : Promise.resolve(),
  ]);
}

async function resolveS3Key(key) {
  const publicBase = process.env.S3_PUBLIC_URL?.replace(/\/$/, '');
  if (publicBase) return `${publicBase}/${key}`;

  const client = getS3Client();
  return getSignedUrl(client, new GetObjectCommand({
    Bucket: process.env.S3_BUCKET,
    Key: key,
  }), { expiresIn: SIGNED_URL_TTL_SECONDS });
}

export async function getPublicUrl(key) {
  if (useS3()) return resolveS3Key(key);

  const parts = key.split('/');
  const folder = parts[0];
  const filename = parts.slice(1).join('/');
  return `${publicApiUrl}/uploads/${folder}/${filename}`;
}

export async function resolveMediaUrl(url, req) {
  if (!url) return url;

  if (url.startsWith(S3_PREFIX)) {
    if (!useS3()) return url;
    return resolveS3Key(url.slice(S3_PREFIX.length));
  }

  // Legacy rows may contain expired presigned S3 URLs — try to recover the object key.
  if (useS3() && url.includes('X-Amz-Signature=')) {
    const key = tryExtractS3KeyFromUrl(url);
    if (key) return resolveS3Key(key);
    return url;
  }

  const base = (req
    ? `${req.protocol}://${req.get('host')}`
    : publicApiUrl
  ).replace(/\/$/, '');

  if (url.startsWith('/')) return `${base}${url}`;

  try {
    const parsed = new URL(url);
    if (isDevHost(parsed.hostname)) {
      return `${base}${parsed.pathname}${parsed.search}`;
    }
  } catch {
    return url;
  }

  return url;
}

export function getLocalUploadPath() {
  return uploadDir;
}
