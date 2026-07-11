import { getPhoneCountry } from '@product-reels/shared';

export function phoneErrorMessage(result, t) {
  if (!result || result.valid) return null;

  switch (result.error) {
    case 'phone_required':
      return t('brokerContactRequired');
    case 'invalid_phone_length':
      return t('phoneLengthInvalid')
        .replace('{digits}', String(result.expected))
        .replace('{country}', result.country);
    case 'invalid_phone_format':
      return t('phoneFormatInvalid').replace('{country}', result.country);
    default:
      return t('phoneInvalid');
  }
}

export function phoneHint(dialCode, t) {
  const country = getPhoneCountry(dialCode);
  if (!country) return '';
  return t('phoneLocalPlaceholder').replace('{digits}', String(country.digits));
}
