import fs from 'fs';
import os from 'os';
import path from 'path';
import multer from 'multer';

const TEMP_DIR = path.join(os.tmpdir(), 'product-reels-uploads');
fs.mkdirSync(TEMP_DIR, { recursive: true });

export const MAX_VIDEO_BYTES = 100 * 1024 * 1024;
export const MAX_IMAGE_BYTES = 5 * 1024 * 1024;

const VIDEO_EXTENSIONS = new Set(['.mp4', '.mov', '.m4v', '.webm', '.avi', '.mkv', '.3gp']);
const IMAGE_EXTENSIONS = new Set(['.jpg', '.jpeg', '.png', '.webp', '.gif', '.heic', '.heif']);

function hasExtension(name, allowed) {
  return allowed.has(path.extname(name || '').toLowerCase());
}

export function isVideoFile(file) {
  if (file.mimetype?.startsWith('video/')) return true;
  if (hasExtension(file.originalname, VIDEO_EXTENSIONS)) return true;
  if (
    file.fieldname === 'video'
    && (!file.mimetype || file.mimetype === 'application/octet-stream')
  ) {
    return true;
  }
  return false;
}

export function isImageFile(file) {
  if (file.mimetype?.startsWith('image/')) return true;
  if (hasExtension(file.originalname, IMAGE_EXTENSIONS)) return true;
  if (
    (file.fieldname === 'thumbnail' || file.fieldname === 'avatar')
    && (!file.mimetype || file.mimetype === 'application/octet-stream')
  ) {
    return true;
  }
  return false;
}

const diskStorage = multer.diskStorage({
  destination: TEMP_DIR,
  filename: (_req, file, cb) => {
    const ext = path.extname(file.originalname)
      || (file.fieldname === 'video' ? '.mp4' : file.fieldname === 'avatar' ? '.jpg' : '.bin');
    cb(null, `${Date.now()}-${Math.random().toString(36).slice(2)}${ext}`);
  },
});

export const productUpload = multer({
  storage: diskStorage,
  limits: { fileSize: MAX_VIDEO_BYTES },
  fileFilter: (_req, file, cb) => {
    if (file.fieldname === 'video' && isVideoFile(file)) return cb(null, true);
    if (file.fieldname === 'thumbnail' && isImageFile(file)) return cb(null, true);
    return cb(new Error('invalid_file_type'));
  },
});

export const avatarUpload = multer({
  storage: diskStorage,
  limits: { fileSize: MAX_IMAGE_BYTES },
  fileFilter: (_req, file, cb) => {
    if (file.fieldname === 'avatar' && isImageFile(file)) return cb(null, true);
    return cb(new Error('invalid_file_type'));
  },
});
