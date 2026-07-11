import mongoose from 'mongoose';
import { PRODUCT_STATUS } from '@product-reels/shared';

const ProductSchema = new mongoose.Schema({
  brokerId: { type: mongoose.Schema.Types.ObjectId, ref: 'User', required: true, index: true },
  title: { type: String, required: true },
  description: { type: String, default: '' },
  keywords: [{ type: String }],
  videoUrl: { type: String, required: true },
  thumbnailUrl: { type: String, default: '' },
  phone: { type: String, default: '' },
  whatsapp: { type: String, default: '' },
  regionId: { type: mongoose.Schema.Types.ObjectId, ref: 'Region', required: true, index: true },
  status: {
    type: String,
    enum: Object.values(PRODUCT_STATUS),
    default: PRODUCT_STATUS.PENDING,
    index: true,
  },
  isSold: { type: Boolean, default: false, index: true },
  rejectionReason: { type: String, default: '' },
}, { timestamps: true });

export const Product = mongoose.model('Product', ProductSchema);
