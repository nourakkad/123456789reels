import mongoose from 'mongoose';
import { REQUEST_STATUS } from '@product-reels/shared';

const BrokerRequestSchema = new mongoose.Schema({
  userId: { type: mongoose.Schema.Types.ObjectId, ref: 'User', default: null },
  guestName: { type: String, default: '' },
  guestPhone: { type: String, default: '' },
  productHint: { type: String, required: true },
  note: { type: String, default: '' },
  regionId: { type: mongoose.Schema.Types.ObjectId, ref: 'Region', required: true },
  brokerId: { type: mongoose.Schema.Types.ObjectId, ref: 'User', default: null, index: true },
  status: {
    type: String,
    enum: Object.values(REQUEST_STATUS),
    default: REQUEST_STATUS.OPEN,
  },
}, { timestamps: true });

export const BrokerRequest = mongoose.model('BrokerRequest', BrokerRequestSchema);
