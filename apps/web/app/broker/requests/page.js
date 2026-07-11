'use client';

import { useEffect, useState } from 'react';
import { DashboardShell } from '../../../components/DashboardShell';
import { api } from '../../../lib/api';
import { useI18n } from '../../../lib/i18n';

export default function BrokerRequestsPage() {
  const { t } = useI18n();
  const [open, setOpen] = useState([]);
  const [mine, setMine] = useState([]);

  async function load() {
    const [o, m] = await Promise.all([
      api('/broker-requests/open'),
      api('/broker-requests/mine'),
    ]);
    setOpen(o);
    setMine(m);
  }

  useEffect(() => { load(); }, []);

  async function assign(id) {
    await api(`/broker-requests/${id}/assign`, { method: 'POST' });
    await load();
  }

  async function closeRequest(id) {
    await api(`/broker-requests/${id}`, {
      method: 'PATCH',
      body: JSON.stringify({ status: 'closed' }),
    });
    await load();
  }

  const nav = [
    { href: '/broker/products', label: t('myProducts') },
    { href: '/broker/requests', label: t('requests') },
    { href: '/broker/profile', label: t('profile') },
  ];

  return (
    <DashboardShell nav={nav} kicker={t('dashboard')} title={t('requests')}>
      <h3 className="section-title">{t('openRequests')}</h3>
      <div style={{ display: 'grid', gap: '0.75rem', marginBottom: '2rem' }}>
        {open.map((r) => (
          <div key={r._id} className="card">
            <strong>{r.productHint}</strong>
            <p className="text-muted">{r.note}</p>
            <p>{r.guestName} — {r.guestPhone}</p>
            <button className="btn btn-primary" onClick={() => assign(r._id)}>{t('assign')}</button>
          </div>
        ))}
      </div>

      <h3 className="section-title">{t('myRequests')}</h3>
      <div style={{ display: 'grid', gap: '0.75rem' }}>
        {mine.map((r) => (
          <div key={r._id} className="card">
            <strong>{r.productHint}</strong>
            <p style={{ color: 'var(--muted)' }}>{r.status}</p>
            {r.status !== 'closed' && (
              <button className="btn btn-ghost" onClick={() => closeRequest(r._id)}>{t('close')}</button>
            )}
          </div>
        ))}
      </div>
    </DashboardShell>
  );
}
