import { Notification } from '../models/Notification.js';
import { User } from '../models/User.js';
import { ROLES } from '@product-reels/shared';

async function sendExpoPush(tokens, title, body, data = {}) {
  const validTokens = tokens.filter(Boolean);
  if (!validTokens.length) return;

  try {
    await fetch('https://exp.host/--/api/v2/push/send', {
      method: 'POST',
      headers: {
        'Content-Type': 'application/json',
        ...(process.env.EXPO_ACCESS_TOKEN ? { Authorization: `Bearer ${process.env.EXPO_ACCESS_TOKEN}` } : {}),
      },
      body: JSON.stringify(validTokens.map((token) => ({
        to: token,
        sound: 'default',
        title,
        body,
        data,
      }))),
    });
  } catch (err) {
    console.error('Push notification failed', err);
  }
}

export async function notifyUser(userId, type, title, body, payload = {}) {
  const notification = await Notification.create({
    userId,
    type,
    title,
    body,
    payload,
  });

  const user = await User.findById(userId);
  if (user?.pushToken) {
    await sendExpoPush([user.pushToken], title, body, { type, ...payload });
  }

  return notification;
}

export async function notifyAdmins(type, title, body, payload = {}) {
  const admins = await User.find({ role: ROLES.ADMIN });
  const notifications = [];
  const tokens = [];

  for (const admin of admins) {
    notifications.push(await Notification.create({
      userId: admin._id,
      type,
      title,
      body,
      payload,
    }));
    if (admin.pushToken) tokens.push(admin.pushToken);
  }

  if (tokens.length) await sendExpoPush(tokens, title, body, { type, ...payload });
  return notifications;
}
