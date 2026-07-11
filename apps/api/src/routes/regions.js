import { Router } from 'express';
import { Region } from '../models/Region.js';
import { authMiddleware, requireAdmin } from '../middleware/auth.js';

const router = Router();

router.get('/', async (_req, res) => {
  const regions = await Region.find({ isActive: true }).sort({ sortOrder: 1, nameEn: 1 });
  res.json(regions);
});

router.get('/all', authMiddleware, requireAdmin, async (_req, res) => {
  const regions = await Region.find().sort({ sortOrder: 1, nameEn: 1 });
  res.json(regions);
});

router.post('/', authMiddleware, requireAdmin, async (req, res) => {
  const { nameAr, nameEn, slug, isActive, sortOrder } = req.body || {};
  if (!nameAr || !nameEn || !slug) return res.status(400).json({ error: 'missing_fields' });

  const region = await Region.create({
    nameAr,
    nameEn,
    slug,
    isActive: isActive ?? true,
    sortOrder: sortOrder ?? 0,
  });
  res.status(201).json(region);
});

router.patch('/:id', authMiddleware, requireAdmin, async (req, res) => {
  const region = await Region.findByIdAndUpdate(req.params.id, req.body, { new: true });
  if (!region) return res.status(404).json({ error: 'not_found' });
  res.json(region);
});

router.delete('/:id', authMiddleware, requireAdmin, async (req, res) => {
  await Region.findByIdAndDelete(req.params.id);
  res.status(204).end();
});

export default router;
