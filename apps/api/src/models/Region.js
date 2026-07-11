import mongoose from 'mongoose';

const RegionSchema = new mongoose.Schema({
  nameAr: { type: String, required: true },
  nameEn: { type: String, required: true },
  slug: { type: String, unique: true, required: true },
  isActive: { type: Boolean, default: true },
  sortOrder: { type: Number, default: 0 },
}, { timestamps: true });

export const Region = mongoose.model('Region', RegionSchema);
