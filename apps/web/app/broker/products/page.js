'use client';



import { useEffect, useState } from 'react';

import { validateStoredPhone } from '@product-reels/shared';
import { DashboardShell } from '../../../components/DashboardShell';
import { api } from '../../../lib/api';
import { useAuth } from '../../../lib/auth';
import { useI18n } from '../../../lib/i18n';



const MAX_VIDEO_BYTES = 100 * 1024 * 1024;

const MAX_THUMB_BYTES = 5 * 1024 * 1024;



export default function BrokerProductsPage() {
  const { user } = useAuth();
  const { t } = useI18n();
  const [products, setProducts] = useState([]);
  const [regions, setRegions] = useState([]);
  const [form, setForm] = useState({
    title: '', description: '', keywords: '', regionId: '',
  });

  const [video, setVideo] = useState(null);

  const [thumbnail, setThumbnail] = useState(null);

  const [videoError, setVideoError] = useState('');

  const [thumbError, setThumbError] = useState('');



  async function load() {

    const [p, r] = await Promise.all([

      api('/products/mine'),

      api('/regions'),

    ]);

    setProducts(p);

    setRegions(r);

    if (!form.regionId && r[0]) setForm((f) => ({ ...f, regionId: r[0]._id }));

  }



  useEffect(() => { load(); }, []);



  async function create(e) {

    e.preventDefault();

    setVideoError('');

    setThumbError('');

    if (video && video.size > MAX_VIDEO_BYTES) {

      setVideoError('Video must be 100 MB or smaller.');

      return;

    }

    if (thumbnail && thumbnail.size > MAX_THUMB_BYTES) {
      setThumbError('Thumbnail must be 5 MB or smaller.');
      return;
    }

    if (!validateStoredPhone(user?.phone).valid || !validateStoredPhone(user?.whatsapp).valid) {
      setVideoError(t('brokerContactRequired'));
      return;
    }

    try {

      const body = new FormData();

      Object.entries(form).forEach(([k, v]) => body.append(k, v));

      if (video) body.append('video', video);

      if (thumbnail) body.append('thumbnail', thumbnail);

      await api('/products', { method: 'POST', body });

      setForm({ title: '', description: '', keywords: '', regionId: form.regionId });

      setVideo(null);

      setThumbnail(null);

      await load();

    } catch (error) {

      const code = String(error?.message || '');

      if (code === 'file_too_large') {

        if (thumbnail) setThumbError('Thumbnail must be 5 MB or smaller.');

        else setVideoError('Video must be 100 MB or smaller.');

      } else if (code === 'invalid_file_type' || code === 'video_required') {

        setVideoError('Unsupported or missing video file.');

      } else if (code === 'upload_timeout') {

        setVideoError('Upload timed out. Try a smaller video or stronger connection.');

      } else {

        setVideoError(code || 'Upload failed');

      }

    }

  }



  async function remove(id) {

    await api(`/products/${id}`, { method: 'DELETE' });

    await load();

  }



  const nav = [

    { href: '/broker/products', label: t('myProducts') },

    { href: '/broker/requests', label: t('requests') },

    { href: '/broker/profile', label: t('profile') },

  ];



  return (

    <DashboardShell nav={nav} kicker={t('dashboard')} title={t('myProducts')}>

      <h3 className="section-title">{t('newProduct')}</h3>
      <p className="text-muted phone-hint">{t('contactFromProfile')}</p>

      <form onSubmit={create} className="card form-grid" style={{ marginBottom: '1.5rem' }}>
        <input className="input" placeholder={t('title')} value={form.title} onChange={(e) => setForm({ ...form, title: e.target.value })} required />
        <textarea className="input" placeholder={t('description')} value={form.description} onChange={(e) => setForm({ ...form, description: e.target.value })} rows={3} />
        <input className="input" placeholder={t('keywords')} value={form.keywords} onChange={(e) => setForm({ ...form, keywords: e.target.value })} />
        <select className="input" value={form.regionId} onChange={(e) => setForm({ ...form, regionId: e.target.value })} required>

          {regions.map((r) => (

            <option key={r._id} value={r._id}>{r.nameAr} / {r.nameEn}</option>

          ))}

        </select>

        <label className="label" style={{ margin: 0 }}>{t('video')}</label>

        <input type="file" accept="video/*" onChange={(e) => { setVideo(e.target.files?.[0] || null); setVideoError(''); }} required />

        {videoError ? <p className="text-danger" style={{ margin: 0 }}>{videoError}</p> : null}

        <label className="label" style={{ margin: 0 }}>{t('thumbnail')}</label>

        <p className="text-muted" style={{ margin: 0, fontSize: '0.875rem' }}>{t('thumbnailHint')}</p>

        <input

          type="file"

          accept="image/*,.heic,.heif"

          onChange={(e) => { setThumbnail(e.target.files?.[0] || null); setThumbError(''); }}

        />

        {thumbnail ? (

          <p className="text-muted" style={{ margin: 0, fontSize: '0.875rem' }}>

            {thumbnail.name}

            {' '}

            <button type="button" className="btn btn-ghost" style={{ padding: 0, minHeight: 0 }} onClick={() => setThumbnail(null)}>

              {t('removeThumbnail')}

            </button>

          </p>

        ) : null}

        {thumbError ? <p className="text-danger" style={{ margin: 0 }}>{thumbError}</p> : null}

        <button className="btn btn-primary" type="submit">{t('add')}</button>

      </form>



      <h3 className="section-title">{t('myProducts')}</h3>

      <table className="table">

        <thead>

          <tr>

            <th>{t('title')}</th>

            <th>Status</th>

            <th></th>

          </tr>

        </thead>

        <tbody>

          {products.map((p) => (

            <tr key={p.id}>

              <td>{p.title}</td>

              <td><span className={`badge badge-${p.status}`}>{p.status}</span></td>

              <td><button className="btn btn-ghost" onClick={() => remove(p.id)}>{t('delete')}</button></td>

            </tr>

          ))}

        </tbody>

      </table>

    </DashboardShell>

  );

}

