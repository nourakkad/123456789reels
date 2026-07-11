import { Router } from 'express';
import bcrypt from 'bcryptjs';
import { ROLES } from '@product-reels/shared';
import { validateStoredPhone } from '@product-reels/shared/phone.js';
import { User } from '../models/User.js';
import { signToken, authMiddleware, requireAdmin } from '../middleware/auth.js';
import { avatarUpload } from '../middleware/upload.js';
import { resolveMediaUrl } from '../services/storage.js';
import { handleAvatarUpload } from '../handlers/avatarUpload.js';

const router = Router();
const MIN_PASSWORD_LENGTH = 8;

function validateBrokerPhoneFields(phone, whatsapp) {
  const phoneResult = validateStoredPhone(phone);
  if (!phoneResult.valid) {
    if (phoneResult.error === 'phone_required') return { error: 'broker_contact_required' };
    if (phoneResult.error === 'invalid_phone_length') {
      return {
        error: 'invalid_phone_length',
        params: { digits: phoneResult.expected, country: phoneResult.country },
      };
    }
    if (phoneResult.error === 'invalid_phone_format') {
      return { error: 'invalid_phone_format', params: { country: phoneResult.country } };
    }
    return { error: 'invalid_phone' };
  }

  const whatsappResult = validateStoredPhone(whatsapp);
  if (!whatsappResult.valid) {
    if (whatsappResult.error === 'phone_required') return { error: 'broker_contact_required' };
    if (whatsappResult.error === 'invalid_phone_length') {
      return {
        error: 'invalid_whatsapp_length',
        params: { digits: whatsappResult.expected, country: whatsappResult.country },
      };
    }
    if (whatsappResult.error === 'invalid_phone_format') {
      return { error: 'invalid_whatsapp_format', params: { country: whatsappResult.country } };
    }
    return { error: 'invalid_whatsapp' };
  }

  return {
    phone: phoneResult.e164,
    whatsapp: whatsappResult.e164,
  };
}

async function serializeUser(user, req) {
  return {
    id: user._id,
    name: user.name,
    email: user.email,
    phone: user.phone,
    whatsapp: user.whatsapp,
    avatarUrl: await resolveMediaUrl(user.avatarUrl, req),
    role: user.role,
    brokerProfile: user.brokerProfile,
  };
}

router.post('/signup', async (req, res) => {
  const { email, password, name } = req.body || {};
  if (!email || !password) return res.status(400).json({ error: 'email_password_required' });
  if (String(password).length < MIN_PASSWORD_LENGTH) return res.status(400).json({ error: 'password_too_short' });

  const existing = await User.findOne({ email });
  if (existing) return res.status(409).json({ error: 'email_in_use' });

  const allowedRole = ROLES.USER;
  const passwordHash = await bcrypt.hash(password, 10);
  const user = await User.create({
    email,
    passwordHash,
    name: name || '',
    role: allowedRole,
  });

  const token = signToken(user);
  res.status(201).json({ token, user: await serializeUser(user, req) });
});

router.post('/login', async (req, res) => {
  const { email, password } = req.body || {};
  const user = await User.findOne({ email });
  if (!user) return res.status(401).json({ error: 'invalid_credentials' });

  const ok = await bcrypt.compare(password || '', user.passwordHash);
  if (!ok) return res.status(401).json({ error: 'invalid_credentials' });

  const token = signToken(user);
  res.json({ token, user: await serializeUser(user, req) });
});

router.get('/me', authMiddleware, async (req, res) => {
  res.json({ user: await serializeUser(req.user, req) });
});

router.put('/me', authMiddleware, async (req, res) => {
  const { name, phone, whatsapp, brokerProfile } = req.body || {};
  if (name !== undefined) req.user.name = name;
  if (phone !== undefined) req.user.phone = String(phone).trim();
  if (whatsapp !== undefined) req.user.whatsapp = String(whatsapp).trim();
  if (brokerProfile !== undefined) req.user.brokerProfile = { ...req.user.brokerProfile, ...brokerProfile };

  if (req.user.role === ROLES.BROKER) {
    const contact = validateBrokerPhoneFields(req.user.phone, req.user.whatsapp);
    if (contact.error) {
      return res.status(400).json({
        error: contact.error,
        ...(contact.params ? { params: contact.params } : {}),
      });
    }
    req.user.phone = contact.phone;
    req.user.whatsapp = contact.whatsapp;
  }

  await req.user.save();
  res.json({ user: await serializeUser(req.user, req) });
});

router.put('/me/password', authMiddleware, async (req, res) => {
  const { password, currentPassword } = req.body || {};
  if (!password) return res.status(400).json({ error: 'password_required' });
  if (String(password).length < MIN_PASSWORD_LENGTH) return res.status(400).json({ error: 'password_too_short' });

  if (currentPassword) {
    const ok = await bcrypt.compare(currentPassword, req.user.passwordHash);
    if (!ok) return res.status(401).json({ error: 'invalid_current_password' });
  }

  req.user.passwordHash = await bcrypt.hash(password, 10);
  await req.user.save();
  res.json({ ok: true });
});

router.put('/me/push-token', authMiddleware, async (req, res) => {
  req.user.pushToken = req.body?.pushToken || '';
  await req.user.save();
  res.json({ ok: true });
});

router.post('/me/avatar', authMiddleware, avatarUpload.single('avatar'), handleAvatarUpload);

router.get('/brokers', async (req, res) => {
  const brokers = await User.find({ role: ROLES.BROKER, 'brokerProfile.isActive': true })
    .select('name phone whatsapp avatarUrl brokerProfile');
  res.json(await Promise.all(brokers.map(async (b) => ({
    id: b._id,
    name: b.name,
    phone: b.phone,
    whatsapp: b.whatsapp,
    avatarUrl: await resolveMediaUrl(b.avatarUrl, req),
    bio: b.brokerProfile?.bio || '',
  }))));
});

router.get('/brokers/:id', async (req, res) => {
  const broker = await User.findOne({ _id: req.params.id, role: ROLES.BROKER });
  if (!broker) return res.status(404).json({ error: 'not_found' });
  res.json({
    id: broker._id,
    name: broker.name,
    phone: broker.phone,
    whatsapp: broker.whatsapp,
    avatarUrl: await resolveMediaUrl(broker.avatarUrl, req),
    bio: broker.brokerProfile?.bio || '',
  });
});

router.get('/users', authMiddleware, requireAdmin, async (req, res) => {
  const users = await User.find().sort({ createdAt: -1 });
  res.json(await Promise.all(users.map((user) => serializeUser(user, req))));
});

router.post('/users', authMiddleware, requireAdmin, async (req, res) => {
  const { email, password, name, role, phone, whatsapp } = req.body || {};
  if (!email || !password) return res.status(400).json({ error: 'email_password_required' });
  if (String(password).length < MIN_PASSWORD_LENGTH) return res.status(400).json({ error: 'password_too_short' });
  if (role && !Object.values(ROLES).includes(role)) return res.status(400).json({ error: 'invalid_role' });

  const existing = await User.findOne({ email });
  if (existing) return res.status(409).json({ error: 'email_in_use' });

  const passwordHash = await bcrypt.hash(password, 10);
  const user = await User.create({
    email,
    passwordHash,
    name: name || '',
    role: role || ROLES.BROKER,
    phone: phone || '',
    whatsapp: whatsapp || '',
  });

  res.status(201).json({ user: await serializeUser(user, req) });
});

router.patch('/users/:id', authMiddleware, requireAdmin, async (req, res) => {
  const user = await User.findById(req.params.id);
  if (!user) return res.status(404).json({ error: 'not_found' });

  const { name, role, phone, whatsapp, brokerProfile } = req.body || {};
  if (name !== undefined) user.name = name;
  if (role !== undefined) {
    if (!Object.values(ROLES).includes(role)) return res.status(400).json({ error: 'invalid_role' });
    user.role = role;
  }
  if (phone !== undefined) user.phone = phone;
  if (whatsapp !== undefined) user.whatsapp = whatsapp;
  if (brokerProfile !== undefined) user.brokerProfile = { ...user.brokerProfile, ...brokerProfile };
  await user.save();
  res.json({ user: await serializeUser(user, req) });
});

export default router;
