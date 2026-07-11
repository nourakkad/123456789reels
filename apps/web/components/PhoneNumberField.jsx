'use client';

import { PHONE_COUNTRIES, getPhoneCountry } from '@product-reels/shared';
import { useI18n } from '../lib/i18n';

export function PhoneNumberField({
  label,
  required = false,
  value,
  onChange,
  error = false,
  hint,
}) {
  const { t, locale } = useI18n();
  const country = getPhoneCountry(value?.dialCode);
  const placeholder = country
    ? t('phoneLocalPlaceholder').replace('{digits}', String(country.digits))
    : t('phone');

  function updateLocal(next) {
    const digits = String(next).replace(/\D/g, '');
    onChange({ dialCode: value?.dialCode || '+971', local: digits });
  }

  return (
    <div className="phone-field">
      {label ? (
        <label className="label" style={{ margin: 0 }}>
          {label}
          {required ? <span className="text-danger"> *</span> : null}
        </label>
      ) : null}
      <div className={`phone-field-row${error ? ' phone-field-row-error' : ''}`}>
        <select
          className="input phone-code-select"
          value={value?.dialCode || '+971'}
          onChange={(e) => onChange({ dialCode: e.target.value, local: value?.local || '' })}
        >
          {PHONE_COUNTRIES.map((item) => (
            <option key={item.code} value={item.code}>
              {item.code}
              {' '}
              {locale === 'ar' ? item.labelAr : item.label}
            </option>
          ))}
        </select>
        <input
          className={`input phone-local-input${error ? ' input-error' : ''}`}
          placeholder={placeholder}
          value={value?.local || ''}
          onChange={(e) => updateLocal(e.target.value)}
          inputMode="numeric"
          maxLength={country?.digits || 15}
        />
      </div>
      {hint ? <p className="text-muted phone-hint">{hint}</p> : null}
    </div>
  );
}
