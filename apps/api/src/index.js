import 'dotenv/config';
import express from 'express';
import cors from 'cors';
import morgan from 'morgan';
import path from 'path';
import mongoose from 'mongoose';
import { ensureUploadDir, getLocalUploadPath, useS3 } from './services/storage.js';
import authRoutes from './routes/auth.js';
import regionRoutes from './routes/regions.js';
import productRoutes from './routes/products.js';
import brokerRequestRoutes from './routes/brokerRequests.js';
import notificationRoutes from './routes/notifications.js';

const app = express();
const port = process.env.PORT || 4000;
const mongoUri = process.env.MONGODB_URI || 'mongodb://localhost:27017/product_reels';
const requestCounts = new Map();

app.set('trust proxy', 1);
app.disable('x-powered-by');
app.use((req, res, next) => {
  res.setHeader('X-Content-Type-Options', 'nosniff');
  res.setHeader('X-Frame-Options', 'DENY');
  res.setHeader('Referrer-Policy', 'no-referrer');
  res.setHeader('Permissions-Policy', 'camera=(), microphone=(), geolocation=()');
  next();
});
app.use((req, res, next) => {
  const now = Date.now();
  const windowMs = 60 * 1000;
  const maxRequests = Number(process.env.RATE_LIMIT_PER_MINUTE || 180);
  const ip = req.ip || req.socket.remoteAddress || 'unknown';
  const current = requestCounts.get(ip) || { count: 0, resetAt: now + windowMs };

  if (current.resetAt <= now) {
    current.count = 0;
    current.resetAt = now + windowMs;
  }

  current.count += 1;
  requestCounts.set(ip, current);

  if (current.count > maxRequests) {
    return res.status(429).json({ error: 'rate_limited' });
  }

  return next();
});
app.use(cors({
  origin: process.env.CORS_ORIGIN ? process.env.CORS_ORIGIN.split(',').map((origin) => origin.trim()) : true,
}));
app.use(express.json({ limit: '1mb' }));
app.use(morgan('dev'));

ensureUploadDir();
app.use('/uploads', (req, res, next) => {
  if (/\.(mp4|mov|m4v|webm)$/i.test(req.path)) {
    res.setHeader('Accept-Ranges', 'bytes');
    if (!res.getHeader('Content-Type')) {
      res.setHeader('Content-Type', 'video/mp4');
    }
  }
  next();
}, express.static(getLocalUploadPath(), {
  dotfiles: 'deny',
  index: false,
  maxAge: '1h',
}));

app.get('/health', (_req, res) => res.json({
  ok: true,
  storage: useS3() ? 's3' : 'local',
}));

app.use('/auth', authRoutes);
app.use('/regions', regionRoutes);
app.use('/products', productRoutes);
app.use('/broker-requests', brokerRequestRoutes);
app.use('/notifications', notificationRoutes);

app.use((err, _req, res, _next) => {
  if (err?.message === 'invalid_file_type') {
    return res.status(400).json({ error: 'invalid_file_type' });
  }
  if (err?.code === 'LIMIT_FILE_SIZE') {
    return res.status(413).json({ error: 'file_too_large' });
  }
  console.error(err);
  return res.status(500).json({ error: 'server_error' });
});

async function start() {
  const isProduction = process.env.NODE_ENV === 'production';

  if (isProduction) {
    if (!process.env.JWT_SECRET || process.env.JWT_SECRET === 'change-me-in-production') {
      console.error('Set a strong JWT_SECRET before running in production.');
      process.exit(1);
    }
    if (!process.env.PUBLIC_API_URL?.startsWith('https://')) {
      console.warn('PUBLIC_API_URL should use HTTPS in production, e.g. https://api.yourdomain.com');
    }
    if (!process.env.MONGODB_URI || process.env.MONGODB_URI.includes('localhost')) {
      console.warn('Use a managed MongoDB URI in production (Atlas or VPS MongoDB).');
    }
    if (useS3()) {
      if (process.env.S3_PUBLIC_URL) {
        console.log(`Video storage: S3 with public CDN at ${process.env.S3_PUBLIC_URL}`);
      } else {
        console.log('Video storage: S3 with fresh signed URLs on each API response.');
      }
    } else if (process.env.UPLOAD_DIR) {
      console.log(`Video storage: VPS/local disk at ${process.env.UPLOAD_DIR}`);
    } else {
      console.warn('Video storage: default local uploads folder. Set UPLOAD_DIR on VPS production.');
    }
  }

  await mongoose.connect(mongoUri);
  app.listen(port, '0.0.0.0', () => {
    console.log(`API listening on http://0.0.0.0:${port}`);
    if (isProduction) {
      console.log(`Public URL: ${process.env.PUBLIC_API_URL || '(not set)'}`);
    } else {
      console.log(`LAN access: use your PC Wi-Fi IP, e.g. http://192.168.1.102:${port}`);
    }
  });
}

start().catch((err) => {
  console.error('Failed to start server', err);
  process.exit(1);
});
