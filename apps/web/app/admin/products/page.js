'use client';

import { useEffect, useState } from 'react';
import { DashboardShell } from '../../../components/DashboardShell';
import { api } from '../../../lib/api';
import { useI18n } from '../../../lib/i18n';

export default function AdminProductsPage() {
  const { t } = useI18n();
  const [pending, setPending] = useState([]);
  const [all, setAll] = useState([]);
  const [rejectReason, setRejectReason] = useState({});

  async function load() {
    const [p, a] = await Promise.all([
      api('/products/pending'),
      api('/products/all'),
    ]);
    setPending(p);
    setAll(a);
  }

  useEffect(() => { load(); }, []);

  async function approve(id) {
    await api(`/products/${id}/approve`, { method: 'POST' });
    await load();
  }

  async function reject(id) {
    await api(`/products/${id}/reject`, {
      method: 'POST',
      body: JSON.stringify({ reason: rejectReason[id] || 'مرفوض' }),
    });
    await load();
  }

  async function remove(id) {
    await api(`/products/${id}`, { method: 'DELETE' });
    await load();
  }

  const nav = [
    { href: '/admin/products', label: t('products') },
    { href: '/admin/regions', label: t('regions') },
    { href: '/admin/brokers', label: t('brokers') },
    { href: '/admin/notifications', label: t('notifications') },
  ];

  return (
    <DashboardShell nav={nav} kicker={t('dashboard')} title={t('products')}>
      <h3 className="section-title">{t('pending')}</h3>
      <div style={{ display: 'grid', gap: '1rem', marginBottom: '2rem' }}>
        {pending.map((p) => (
          <div key={p.id} className="card">
            <div style={{ display: 'flex', justifyContent: 'space-between', gap: '1rem' }}>
              <div>
                <h3 style={{ margin: '0 0 0.5rem' }}>{p.title}</h3>
                <p className="text-muted" style={{ margin: 0 }}>{p.description}</p>
                <p style={{ margin: '0.5rem 0 0' }}>{p.broker?.name}</p>
                {p.videoUrl && (
                  <video src={p.videoUrl} controls style={{ marginTop: '0.75rem', maxWidth: 320, borderRadius: 8 }} />
                )}
              </div>
              <div style={{ display: 'flex', flexDirection: 'column', gap: '0.5rem', minWidth: 200 }}>
                <button className="btn btn-primary" onClick={() => approve(p.id)}>{t('approve')}</button>
                <input className="input" placeholder={t('rejectionReason')} value={rejectReason[p.id] || ''} onChange={(e) => setRejectReason({ ...rejectReason, [p.id]: e.target.value })} />
                <button className="btn btn-danger" onClick={() => reject(p.id)}>{t('reject')}</button>
                <button className="btn btn-ghost" onClick={() => remove(p.id)}>{t('delete')}</button>
              </div>
            </div>
          </div>
        ))}
        {pending.length === 0 && <p className="text-muted">—</p>}
      </div>

      <h3 className="section-title">{t('products')}</h3>
      <table className="table">
        <thead>
          <tr>
            <th>{t('title')}</th>
            <th>{t('region')}</th>
            <th>Status</th>
            <th></th>
          </tr>
        </thead>
        <tbody>
          {all.map((p) => (
            <tr key={p.id}>
              <td>{p.title}</td>
              <td>{p.regionId}</td>
              <td><span className={`badge badge-${p.status}`}>{p.status}</span></td>
              <td><button className="btn btn-ghost" onClick={() => remove(p.id)}>{t('delete')}</button></td>
            </tr>
          ))}
        </tbody>
      </table>
    </DashboardShell>
  );
}
