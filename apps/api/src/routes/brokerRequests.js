import { Router } from 'express';
import { REQUEST_STATUS, NOTIFICATION_TYPES } from '@product-reels/shared';
import { BrokerRequest } from '../models/BrokerRequest.js';
import { User } from '../models/User.js';
import { authMiddleware, requireBroker, optionalAuth } from '../middleware/auth.js';
import { notifyUser } from '../services/notifications.js';

const router = Router();

router.post('/', optionalAuth, async (req, res) => {
  const { productHint, note, regionId, guestName, guestPhone, brokerId } = req.body || {};
  if (!String(productHint || '').trim() || !regionId) return res.status(400).json({ error: 'missing_fields' });
  if (brokerId) {
    const broker = await User.findOne({ _id: brokerId, role: 'broker', 'brokerProfile.isActive': true });
    if (!broker) return res.status(400).json({ error: 'invalid_broker' });
  }

  const request = await BrokerRequest.create({
    userId: req.user?._id || null,
    guestName: String(guestName || req.user?.name || '').trim(),
    guestPhone: String(guestPhone || req.user?.phone || '').trim(),
    productHint: String(productHint).trim(),
    note: String(note || '').trim(),
    regionId,
    brokerId: brokerId || null,
    status: brokerId ? REQUEST_STATUS.ASSIGNED : REQUEST_STATUS.OPEN,
  });

  if (brokerId) {
    await notifyUser(
      brokerId,
      NOTIFICATION_TYPES.BROKER_REQUEST,
      'طلب منتج جديد',
      `طلب جديد: ${productHint}`,
      { requestId: request._id.toString() },
    );
  }

  res.status(201).json(request);
});

router.get('/mine', authMiddleware, requireBroker, async (req, res) => {
  const filter = { brokerId: req.user._id };
  const requests = await BrokerRequest.find(filter).sort({ createdAt: -1 });
  res.json(requests);
});

router.get('/open', authMiddleware, requireBroker, async (_req, res) => {
  const requests = await BrokerRequest.find({
    status: REQUEST_STATUS.OPEN,
  }).sort({ createdAt: -1 });
  res.json(requests);
});

router.post('/:id/assign', authMiddleware, requireBroker, async (req, res) => {
  const request = await BrokerRequest.findById(req.params.id);
  if (!request) return res.status(404).json({ error: 'not_found' });
  if (request.status !== REQUEST_STATUS.OPEN && request.brokerId?.toString() !== req.user._id.toString()) {
    return res.status(409).json({ error: 'already_assigned' });
  }

  request.brokerId = req.user._id;
  request.status = REQUEST_STATUS.ASSIGNED;
  await request.save();
  res.json(request);
});

router.patch('/:id', authMiddleware, requireBroker, async (req, res) => {
  const request = await BrokerRequest.findById(req.params.id);
  if (!request) return res.status(404).json({ error: 'not_found' });
  if (request.brokerId?.toString() !== req.user._id.toString()) {
    return res.status(403).json({ error: 'forbidden' });
  }

  const { status, note } = req.body || {};
  if (status !== undefined) {
    if (![REQUEST_STATUS.ASSIGNED, REQUEST_STATUS.CLOSED].includes(status)) {
      return res.status(400).json({ error: 'invalid_status' });
    }
    request.status = status;
  }
  if (note !== undefined) request.note = String(note).trim();
  await request.save();
  res.json(request);
});

export default router;
