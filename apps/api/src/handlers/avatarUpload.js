import { storeFile, resolveMediaUrl, deleteStoredFile } from '../services/storage.js';

export async function handleAvatarUpload(req, res) {
  if (!req.file) return res.status(400).json({ error: 'file_required' });

  const previousUrl = req.user.avatarUrl;
  const stored = await storeFile(req.file, 'avatars');
  req.user.avatarUrl = stored.url;
  await req.user.save();
  await deleteStoredFile(previousUrl);

  res.json({ avatarUrl: await resolveMediaUrl(stored.url, req) });
}
