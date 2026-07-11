import { Router } from 'express';
import { PRODUCT_STATUS, NOTIFICATION_TYPES } from '@product-reels/shared';
import { Product } from '../models/Product.js';
import { User } from '../models/User.js';
import {
  authMiddleware,
  requireAdmin,
  requireBroker,
  optionalAuth,
} from '../middleware/auth.js';
import { productUpload, MAX_IMAGE_BYTES } from '../middleware/upload.js';
import { storeFile, resolveMediaUrl, deleteStoredFile, deleteProductMedia } from '../services/storage.js';
import { notifyAdmins, notifyUser } from '../services/notifications.js';

const router = Router();

async function serializeBroker(broker, req) {
  if (!broker) return undefined;
  return {
    id: broker._id,
    name: broker.name,
    phone: broker.phone,
    whatsapp: broker.whatsapp,
    avatarUrl: await resolveMediaUrl(broker.avatarUrl, req),
    bio: broker.brokerProfile?.bio || '',
  };
}

async function serializeProduct(product, broker, req) {
  const [videoUrl, thumbnailUrl, brokerData] = await Promise.all([
    resolveMediaUrl(product.videoUrl, req),
    resolveMediaUrl(product.thumbnailUrl, req),
    serializeBroker(broker, req),
  ]);

  return {
    id: product._id,
    title: product.title,
    description: product.description,
    keywords: product.keywords,
    videoUrl,
    thumbnailUrl,
    phone: product.phone,
    whatsapp: product.whatsapp,
    regionId: product.regionId,
    status: product.status,
    isSold: Boolean(product.isSold),
    rejectionReason: product.rejectionReason,
    brokerId: product.brokerId,
    broker: brokerData,
    createdAt: product.createdAt,
    updatedAt: product.updatedAt,
  };
}

async function mapProducts(products, brokerMap, req, fallbackBroker) {
  return Promise.all(products.map((p) => serializeProduct(
    p,
    brokerMap ? brokerMap[p.brokerId.toString()] : fallbackBroker,
    req,
  )));
}

router.get('/reels', optionalAuth, async (req, res) => {
  const { regionId } = req.query;
  const filter = { status: PRODUCT_STATUS.APPROVED, isSold: { $ne: true } };
  if (regionId) filter.regionId = regionId;

  const products = await Product.find(filter).sort({ createdAt: -1 }).limit(50);
  const brokerIds = [...new Set(products.map((p) => p.brokerId.toString()))];
  const brokers = await User.find({ _id: { $in: brokerIds } });
  const brokerMap = Object.fromEntries(brokers.map((b) => [b._id.toString(), b]));

  res.json(await mapProducts(products, brokerMap, req));
});

router.get('/broker/:brokerId', async (req, res) => {
  const products = await Product.find({
    brokerId: req.params.brokerId,
    status: PRODUCT_STATUS.APPROVED,
  }).sort({ createdAt: -1 });
  const broker = await User.findById(req.params.brokerId);
  res.json({
    broker: await serializeBroker(broker, req),
    products: await mapProducts(products, null, req, broker),
  });
});

router.get('/mine', authMiddleware, requireBroker, async (req, res) => {
  const filter = req.user.role === 'admin' ? {} : { brokerId: req.user._id };
  const products = await Product.find(filter).sort({ createdAt: -1 });
  res.json(await mapProducts(products, null, req, req.user));
});

router.get('/pending', authMiddleware, requireAdmin, async (req, res) => {
  const products = await Product.find({ status: PRODUCT_STATUS.PENDING }).sort({ createdAt: -1 });
  const brokerIds = products.map((p) => p.brokerId);
  const brokers = await User.find({ _id: { $in: brokerIds } });
  const brokerMap = Object.fromEntries(brokers.map((b) => [b._id.toString(), b]));
  res.json(await mapProducts(products, brokerMap, req));
});

router.get('/all', authMiddleware, requireAdmin, async (req, res) => {
  const products = await Product.find().sort({ createdAt: -1 });
  const brokerIds = products.map((p) => p.brokerId);
  const brokers = await User.find({ _id: { $in: brokerIds } });
  const brokerMap = Object.fromEntries(brokers.map((b) => [b._id.toString(), b]));
  res.json(await mapProducts(products, brokerMap, req));
});

router.post('/', authMiddleware, requireBroker, productUpload.fields([
  { name: 'video', maxCount: 1 },
  { name: 'thumbnail', maxCount: 1 },
]), async (req, res) => {
  const { title, description, keywords, phone, whatsapp, regionId } = req.body || {};
  if (!String(title || '').trim() || !regionId) return res.status(400).json({ error: 'missing_fields' });

  const videoFile = req.files?.video?.[0];
  if (!videoFile) return res.status(400).json({ error: 'video_required' });

  const stored = await storeFile(videoFile, 'videos');
  let thumbnailUrl = '';
  const thumbFile = req.files?.thumbnail?.[0];
  if (thumbFile) {
    if (thumbFile.size > MAX_IMAGE_BYTES) {
      return res.status(413).json({ error: 'file_too_large' });
    }
    const thumb = await storeFile(thumbFile, 'thumbnails');
    thumbnailUrl = thumb.url;
  }

  const parsedKeywords = keywords
    ? (Array.isArray(keywords) ? keywords : String(keywords).split(',').map((k) => k.trim()).filter(Boolean))
    : [];

  const product = await Product.create({
    brokerId: req.user._id,
    title: String(title).trim(),
    description: String(description || '').trim(),
    keywords: parsedKeywords,
    videoUrl: stored.url,
    thumbnailUrl,
    phone: String(phone || req.user.phone || '').trim(),
    whatsapp: String(whatsapp || req.user.whatsapp || '').trim(),
    regionId,
    status: PRODUCT_STATUS.PENDING,
  });

  await notifyAdmins(
    NOTIFICATION_TYPES.PRODUCT_PENDING,
    'منتج جديد بانتظار المراجعة',
    `${req.user.name || req.user.email} أضاف منتج: ${title}`,
    { productId: product._id.toString() },
  );

  res.status(201).json(await serializeProduct(product, req.user, req));
});

router.patch('/:id', authMiddleware, requireBroker, productUpload.fields([
  { name: 'video', maxCount: 1 },
  { name: 'thumbnail', maxCount: 1 },
]), async (req, res) => {
  const product = await Product.findById(req.params.id);
  if (!product) return res.status(404).json({ error: 'not_found' });
  if (req.user.role !== 'admin' && product.brokerId.toString() !== req.user._id.toString()) {
    return res.status(403).json({ error: 'forbidden' });
  }

  const { title, description, keywords, phone, whatsapp, regionId } = req.body || {};
  if (title !== undefined) product.title = title;
  if (description !== undefined) product.description = description;
  if (phone !== undefined) product.phone = phone;
  if (whatsapp !== undefined) product.whatsapp = whatsapp;
  if (regionId !== undefined) product.regionId = regionId;
  if (keywords !== undefined) {
    product.keywords = Array.isArray(keywords)
      ? keywords
      : String(keywords).split(',').map((k) => k.trim()).filter(Boolean);
  }

  const videoFile = req.files?.video?.[0];
  if (videoFile) {
    const previousVideoUrl = product.videoUrl;
    const stored = await storeFile(videoFile, 'videos');
    product.videoUrl = stored.url;
    await deleteStoredFile(previousVideoUrl);
  }

  const thumbFile = req.files?.thumbnail?.[0];
  if (thumbFile) {
    if (thumbFile.size > MAX_IMAGE_BYTES) {
      return res.status(413).json({ error: 'file_too_large' });
    }
    const previousThumbUrl = product.thumbnailUrl;
    const thumb = await storeFile(thumbFile, 'thumbnails');
    product.thumbnailUrl = thumb.url;
    await deleteStoredFile(previousThumbUrl);
  }

  if (product.status === PRODUCT_STATUS.APPROVED) {
    product.status = PRODUCT_STATUS.PENDING;
  }

  await product.save();

  if (product.status === PRODUCT_STATUS.PENDING) {
    await notifyAdmins(
      NOTIFICATION_TYPES.PRODUCT_PENDING,
      'منتج محدّث بانتظار المراجعة',
      `تم تحديث المنتج: ${product.title}`,
      { productId: product._id.toString() },
    );
  }

  res.json(await serializeProduct(product, req.user, req));
});

router.post('/:id/approve', authMiddleware, requireAdmin, async (req, res) => {
  const product = await Product.findById(req.params.id);
  if (!product) return res.status(404).json({ error: 'not_found' });

  product.status = PRODUCT_STATUS.APPROVED;
  product.rejectionReason = '';
  await product.save();

  await notifyUser(
    product.brokerId,
    NOTIFICATION_TYPES.PRODUCT_APPROVED,
    'تم قبول المنتج',
    `تم قبول منتجك: ${product.title}`,
    { productId: product._id.toString() },
  );

  res.json(await serializeProduct(product, null, req));
});

router.post('/:id/reject', authMiddleware, requireAdmin, async (req, res) => {
  const product = await Product.findById(req.params.id);
  if (!product) return res.status(404).json({ error: 'not_found' });

  product.status = PRODUCT_STATUS.REJECTED;
  product.rejectionReason = req.body?.reason || 'مرفوض';
  await product.save();

  await notifyUser(
    product.brokerId,
    NOTIFICATION_TYPES.PRODUCT_REJECTED,
    'تم رفض المنتج',
    `تم رفض منتجك: ${product.title}. السبب: ${product.rejectionReason}`,
    { productId: product._id.toString() },
  );

  res.json(await serializeProduct(product, null, req));
});

router.post('/:id/sold', authMiddleware, requireBroker, async (req, res) => {
  const product = await Product.findById(req.params.id);
  if (!product) return res.status(404).json({ error: 'not_found' });
  if (req.user.role !== 'admin' && product.brokerId.toString() !== req.user._id.toString()) {
    return res.status(403).json({ error: 'forbidden' });
  }

  product.isSold = true;
  await product.save();

  res.json(await serializeProduct(product, req.user, req));
});

router.delete('/:id', authMiddleware, requireBroker, async (req, res) => {
  const product = await Product.findById(req.params.id);
  if (!product) return res.status(404).json({ error: 'not_found' });
  if (req.user.role !== 'admin' && product.brokerId.toString() !== req.user._id.toString()) {
    return res.status(403).json({ error: 'forbidden' });
  }
  await deleteProductMedia(product);
  await product.deleteOne();
  res.status(204).end();
});

export default router;
