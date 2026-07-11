import { Router } from 'express';
import { Notification } from '../models/Notification.js';
import { authMiddleware } from '../middleware/auth.js';
import { avatarUpload } from '../middleware/upload.js';
import { handleAvatarUpload } from '../handlers/avatarUpload.js';

const router = Router();

router.get('/', authMiddleware, async (req, res) => {
  const notifications = await Notification.find({ userId: req.user._id })
    .sort({ createdAt: -1 })
    .limit(50);
  res.json(notifications);
});

router.post('/read-all', authMiddleware, async (req, res) => {
  await Notification.updateMany(
    { userId: req.user._id, readAt: null },
    { readAt: new Date() },
  );
  res.json({ ok: true });
});

router.post('/upload-avatar', authMiddleware, avatarUpload.single('avatar'), handleAvatarUpload);

export default router;
