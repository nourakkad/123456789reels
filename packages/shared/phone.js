export const DEFAULT_DIAL_CODE = '+971';

export const PHONE_COUNTRIES = [
  { code: '+971', label: 'UAE', labelAr: 'الإمارات', digits: 9, pattern: /^5\d{8}$/ },
  { code: '+966', label: 'Saudi Arabia', labelAr: 'السعودية', digits: 9, pattern: /^5\d{8}$/ },
  { code: '+965', label: 'Kuwait', labelAr: 'الكويت', digits: 8, pattern: /^\d{8}$/ },
  { code: '+973', label: 'Bahrain', labelAr: 'البحرين', digits: 8, pattern: /^\d{8}$/ },
  { code: '+974', label: 'Qatar', labelAr: 'قطر', digits: 8, pattern: /^\d{8}$/ },
  { code: '+968', label: 'Oman', labelAr: 'عُمان', digits: 8, pattern: /^\d{8}$/ },
  { code: '+962', label: 'Jordan', labelAr: 'الأردن', digits: 9, pattern: /^7\d{8}$/ },
  { code: '+961', label: 'Lebanon', labelAr: 'لبنان', digits: 8, pattern: /^\d{7,8}$/ },
  { code: '+20', label: 'Egypt', labelAr: 'مصر', digits: 10, pattern: /^1\d{9}$/ },
  { code: '+91', label: 'India', labelAr: 'الهند', digits: 10, pattern: /^[6-9]\d{9}$/ },
  { code: '+44', label: 'UK', labelAr: 'بريطانيا', digits: 10, pattern: /^7\d{9}$/ },
  { code: '+1', label: 'US / Canada', labelAr: 'أمريكا / كندا', digits: 10, pattern: /^\d{10}$/ },
];

const SORTED_CODES = [...PHONE_COUNTRIES]
  .map((country) => country.code)
  .sort((a, b) => b.length - a.length);

export function getPhoneCountry(dialCode) {
  return PHONE_COUNTRIES.find((country) => country.code === dialCode) || null;
}

export function normalizeLocalDigits(dialCode, local) {
  let digits = String(local || '').replace(/\D/g, '');
  if (dialCode === DEFAULT_DIAL_CODE && digits.startsWith('0')) {
    digits = digits.slice(1);
  }
  return digits;
}

export function buildE164(dialCode, local) {
  const national = normalizeLocalDigits(dialCode, local);
  if (!national) return '';
  return `${dialCode}${national}`;
}

export function parseStoredPhone(value, defaultDialCode = DEFAULT_DIAL_CODE) {
  const raw = String(value || '').trim();
  if (!raw) {
    return { dialCode: defaultDialCode, local: '' };
  }

  if (raw.startsWith('+')) {
    const digits = raw.slice(1).replace(/\D/g, '');
    for (const code of SORTED_CODES) {
      const codeDigits = code.slice(1);
      if (digits.startsWith(codeDigits)) {
        return {
          dialCode: code,
          local: digits.slice(codeDigits.length),
        };
      }
    }
  }

  const digits = raw.replace(/\D/g, '');
  if (digits.startsWith('00')) {
    return parseStoredPhone(`+${digits.slice(2)}`, defaultDialCode);
  }

  return {
    dialCode: defaultDialCode,
    local: normalizeLocalDigits(defaultDialCode, digits),
  };
}

export function validatePhone(dialCode, local) {
  const country = getPhoneCountry(dialCode);
  const national = normalizeLocalDigits(dialCode, local);

  if (!national) {
    return { valid: false, error: 'phone_required' };
  }

  if (!country) {
    return { valid: false, error: 'invalid_phone' };
  }

  if (national.length !== country.digits) {
    return {
      valid: false,
      error: 'invalid_phone_length',
      expected: country.digits,
      country: country.label,
    };
  }

  if (country.pattern && !country.pattern.test(national)) {
    return { valid: false, error: 'invalid_phone_format', country: country.label };
  }

  return { valid: true, e164: buildE164(dialCode, national) };
}

export function validateStoredPhone(value) {
  const { dialCode, local } = parseStoredPhone(value);
  return validatePhone(dialCode, local);
}

export function formatPhoneDisplay(value) {
  const { dialCode, local } = parseStoredPhone(value);
  if (!local) return '';
  return `${dialCode} ${local}`;
}
