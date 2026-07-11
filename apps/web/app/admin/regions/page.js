'use client';

import { useEffect, useState } from 'react';
import { DashboardShell } from '../../../components/DashboardShell';
import { api } from '../../../lib/api';
import { useI18n } from '../../../lib/i18n';

export default function AdminRegionsPage() {
  const { t } = useI18n();
  const [regions, setRegions] = useState([]);
  const [form, setForm] = useState({ nameAr: '', nameEn: '', slug: '', sortOrder: 0, isActive: true });

  async function load() {
    setRegions(await api('/regions/all'));
  }

  useEffect(() => { load(); }, []);

  async function create(e) {
    e.preventDefault();
    await api('/regions', { method: 'POST', body: JSON.stringify(form) });
    setForm({ nameAr: '', nameEn: '', slug: '', sortOrder: 0, isActive: true });
    await load();
  }

  async function remove(id) {
    await api(`/regions/${id}`, { method: 'DELETE' });
    await load();
  }

  const nav = [
    { href: '/admin/products', label: t('products') },
    { href: '/admin/regions', label: t('regions') },
    { href: '/admin/brokers', label: t('brokers') },
    { href: '/admin/notifications', label: t('notifications') },
  ];

  return (
    <DashboardShell nav={nav} kicker={t('dashboard')} title={t('regions')}>
      <h3 className="section-title">{t('add')}</h3>
      <form onSubmit={create} className="card form-grid" style={{ marginBottom: '1.5rem' }}>
        <div>
          <label className="label">{t('nameAr')}</label>
          <input className="input" value={form.nameAr} onChange={(e) => setForm({ ...form, nameAr: e.target.value })} required />
        </div>
        <div>
          <label className="label">{t('nameEn')}</label>
          <input className="input" value={form.nameEn} onChange={(e) => setForm({ ...form, nameEn: e.target.value })} required />
        </div>
        <div>
          <label className="label">{t('slug')}</label>
          <input className="input" value={form.slug} onChange={(e) => setForm({ ...form, slug: e.target.value })} required />
        </div>
        <button className="btn btn-primary" type="submit">{t('add')}</button>
      </form>

      <table className="table">
        <thead>
          <tr>
            <th>{t('nameAr')}</th>
            <th>{t('nameEn')}</th>
            <th>{t('slug')}</th>
            <th></th>
          </tr>
        </thead>
        <tbody>
          {regions.map((r) => (
            <tr key={r._id}>
              <td>{r.nameAr}</td>
              <td>{r.nameEn}</td>
              <td>{r.slug}</td>
              <td><button className="btn btn-ghost" onClick={() => remove(r._id)}>{t('delete')}</button></td>
            </tr>
          ))}
        </tbody>
      </table>
    </DashboardShell>
  );
}
