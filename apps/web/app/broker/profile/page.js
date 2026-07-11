'use client';



import { useRef, useState } from 'react';

import { parseStoredPhone, validatePhone, getPhoneCountry } from '@product-reels/shared';

import { DashboardShell } from '../../../components/DashboardShell';

import { PhoneNumberField } from '../../../components/PhoneNumberField';

import { api } from '../../../lib/api';

import { useAuth } from '../../../lib/auth';

import { useI18n } from '../../../lib/i18n';



const MAX_AVATAR_BYTES = 5 * 1024 * 1024;



function phoneErrorMessage(result, t) {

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



function phoneHint(dialCode, t) {

  const country = getPhoneCountry(dialCode);

  if (!country) return '';

  return t('phoneLocalPlaceholder').replace('{digits}', String(country.digits));

}



function formatApiMessage(error, t) {

  const code = String(error?.message || '');

  const map = {

    broker_contact_required: t('brokerContactRequired'),

    invalid_phone: t('phoneInvalid'),

    invalid_whatsapp: t('phoneInvalid'),

    invalid_phone_length: t('phoneLengthInvalid'),

    invalid_phone_format: t('phoneFormatInvalid'),

    invalid_whatsapp_length: t('phoneLengthInvalid'),

    invalid_whatsapp_format: t('phoneFormatInvalid'),

  };

  let message = map[code] || code || 'Save failed';

  if (error?.params) {

    Object.entries(error.params).forEach(([name, value]) => {

      message = message.replace(`{${name}}`, String(value));

    });

  }

  return message;

}



export default function BrokerProfilePage() {

  const { user, setUser } = useAuth();

  const { t } = useI18n();

  const fileInputRef = useRef(null);

  const [form, setForm] = useState({

    name: user?.name || '',

    bio: user?.brokerProfile?.bio || '',

  });

  const [phone, setPhone] = useState(() => parseStoredPhone(user?.phone));

  const [whatsapp, setWhatsapp] = useState(() => parseStoredPhone(user?.whatsapp));

  const [passwords, setPasswords] = useState({ currentPassword: '', password: '' });

  const [message, setMessage] = useState('');
  const [messageType, setMessageType] = useState('success');

  const [uploadingAvatar, setUploadingAvatar] = useState(false);

  const [fieldErrors, setFieldErrors] = useState({ phone: false, whatsapp: false });



  async function saveProfile(e) {

    e.preventDefault();

    const phoneResult = validatePhone(phone.dialCode, phone.local);

    const whatsappResult = validatePhone(whatsapp.dialCode, whatsapp.local);

    const nextErrors = {

      phone: !phoneResult.valid,

      whatsapp: !whatsappResult.valid,

    };

    setFieldErrors(nextErrors);

    if (nextErrors.phone || nextErrors.whatsapp) {
      setMessageType('error');
      setMessage(phoneErrorMessage(!phoneResult.valid ? phoneResult : whatsappResult, t));
      return;
    }

    setMessage('');
    try {

      const data = await api('/auth/me', {

        method: 'PUT',

        body: JSON.stringify({

          name: form.name,

          phone: phoneResult.e164,

          whatsapp: whatsappResult.e164,

          brokerProfile: { bio: form.bio },

        }),

      });

      setUser(data.user);

      setFieldErrors({ phone: false, whatsapp: false });
      setMessageType('success');
      setMessage(t('profileSaved'));
    } catch (error) {
      setMessageType('error');
      setMessage(formatApiMessage(error, t));
    }
  }

  async function savePassword(e) {
    e.preventDefault();
    try {
      await api('/auth/me/password', {
        method: 'PUT',
        body: JSON.stringify(passwords),
      });
      setPasswords({ currentPassword: '', password: '' });
      setMessageType('success');
      setMessage(t('passwordUpdated'));
    } catch (error) {
      setMessageType('error');
      setMessage(error.message || 'Password update failed');
    }
  }



  async function uploadAvatar(file) {

    if (!file) return;

    if (file.size > MAX_AVATAR_BYTES) {
      setMessageType('error');
      setMessage('Photo must be 5 MB or smaller');
      return;
    }

    setUploadingAvatar(true);
    setMessage('');
    try {
      const body = new FormData();
      body.append('avatar', file);
      const data = await api('/auth/me/avatar', { method: 'POST', body });
      setUser({ ...user, avatarUrl: data.avatarUrl });
      setMessageType('success');
      setMessage('Profile photo updated');
    } catch (error) {
      setMessageType('error');
      const code = String(error?.message || '');
      if (code === 'file_too_large') setMessage('Photo must be 5 MB or smaller');
      else if (code === 'invalid_file_type' || code === 'file_required') setMessage('Unsupported or missing photo');
      else if (code === 'upload_timeout') setMessage('Upload timed out. Try again on Wi‑Fi.');
      else setMessage(code || 'Upload failed');

    } finally {

      setUploadingAvatar(false);

      if (fileInputRef.current) fileInputRef.current.value = '';

    }

  }



  const nav = [

    { href: '/broker/products', label: t('myProducts') },

    { href: '/broker/requests', label: t('requests') },

    { href: '/broker/profile', label: t('profile') },

  ];



  const avatarSrc = user?.avatarUrl || '';

  const initial = (user?.name || 'B').slice(0, 1).toUpperCase();



  return (

    <DashboardShell nav={nav} kicker={t('dashboard')} title={t('profile')} subtitle={user?.email}>

      {message && <p className={messageType === 'error' ? 'text-danger' : 'text-success'}>{message}</p>}



      <div className="card avatar-card">

        {avatarSrc ? (

          <img

            src={avatarSrc}

            alt={user?.name || 'Avatar'}

            style={{ width: 96, height: 96, borderRadius: '50%', objectFit: 'cover', border: '2px solid var(--primary)' }}

          />

        ) : (

          <div className="avatar-fallback">

            {initial}

          </div>

        )}

        <input

          ref={fileInputRef}

          type="file"

          accept="image/*,.heic,.heif"

          hidden

          onChange={(e) => uploadAvatar(e.target.files?.[0] || null)}

        />

        <button

          type="button"

          className="btn btn-ghost"

          disabled={uploadingAvatar}

          onClick={() => fileInputRef.current?.click()}

        >

          {uploadingAvatar ? '...' : 'Change photo'}

        </button>

      </div>



      <form onSubmit={saveProfile} className="card form-grid" style={{ marginBottom: '1.5rem' }}>

        <input className="input" placeholder={t('name')} value={form.name} onChange={(e) => setForm({ ...form, name: e.target.value })} />

        <PhoneNumberField

          label={t('phone')}

          required

          value={phone}

          onChange={(next) => {

            setPhone(next);

            setFieldErrors((current) => ({ ...current, phone: false }));

          }}

          error={fieldErrors.phone}

          hint={phoneHint(phone.dialCode, t)}

        />

        <PhoneNumberField

          label={t('whatsapp')}

          required

          value={whatsapp}

          onChange={(next) => {

            setWhatsapp(next);

            setFieldErrors((current) => ({ ...current, whatsapp: false }));

          }}

          error={fieldErrors.whatsapp}

          hint={phoneHint(whatsapp.dialCode, t)}

        />

        <textarea className="input" placeholder="Bio" value={form.bio} onChange={(e) => setForm({ ...form, bio: e.target.value })} rows={3} />

        <button className="btn btn-primary" type="submit">{t('save')}</button>

      </form>



      <h3 className="section-title">{t('changePassword')}</h3>

      <form onSubmit={savePassword} className="card form-grid">

        <input className="input" type="password" placeholder={t('currentPassword')} value={passwords.currentPassword} onChange={(e) => setPasswords({ ...passwords, currentPassword: e.target.value })} />

        <input className="input" type="password" placeholder={t('newPassword')} value={passwords.password} onChange={(e) => setPasswords({ ...passwords, password: e.target.value })} required />

        <button className="btn btn-primary" type="submit">{t('save')}</button>

      </form>

    </DashboardShell>

  );

}

