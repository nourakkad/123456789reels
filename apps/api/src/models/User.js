import mongoose from 'mongoose';
import { ROLES } from '@product-reels/shared';

const UserSchema = new mongoose.Schema({
  name: { type: String, default: '' },
  email: { type: String, unique: true, required: true, index: true },
  passwordHash: { type: String, required: true },
  phone: { type: String, default: '' },
  whatsapp: { type: String, default: '' },
  avatarUrl: { type: String, default: '' },
  role: { type: String, enum: Object.values(ROLES), default: ROLES.USER },
  pushToken: { type: String, default: '' },
  brokerProfile: {
    bio: { type: String, default: '' },
    isActive: { type: Boolean, default: true },
  },
}, { timestamps: true });

export const User = mongoose.model('User', UserSchema);
