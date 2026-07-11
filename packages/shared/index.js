export const ROLES = {
  USER: 'user',
  BROKER: 'broker',
  ADMIN: 'admin',
};

export const PRODUCT_STATUS = {
  PENDING: 'pending',
  APPROVED: 'approved',
  REJECTED: 'rejected',
};

export const REQUEST_STATUS = {
  OPEN: 'open',
  ASSIGNED: 'assigned',
  CLOSED: 'closed',
};

export const NOTIFICATION_TYPES = {
  PRODUCT_PENDING: 'product_pending',
  PRODUCT_APPROVED: 'product_approved',
  PRODUCT_REJECTED: 'product_rejected',
  BROKER_REQUEST: 'broker_request',
};

export {
  DEFAULT_DIAL_CODE,
  PHONE_COUNTRIES,
  buildE164,
  formatPhoneDisplay,
  getPhoneCountry,
  normalizeLocalDigits,
  parseStoredPhone,
  validatePhone,
  validateStoredPhone,
} from './phone.js';
