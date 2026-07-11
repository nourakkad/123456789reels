'use client';

import { useEffect, useState } from 'react';
import { DashboardShell } from '../../../components/DashboardShell';
import { api } from '../../../lib/api';
import { useI18n } from '../../../lib/i18n';

export default function AdminNotificationsPage() {
  const { t } = useI18n();
  const [items, setItems] = useState([]);

  useEffect(() => {
    api('/notifications').then(setItems);
  }, []);

  const nav = [
    { href: '/admin/products', label: t('products') },
    { href: '/admin/regions', label: t('regions') },
    { href: '/admin/brokers', label: t('brokers') },
    { href: '/admin/notifications', label: t('notifications') },
  ];

  return (
    <DashboardShell nav={nav} kicker={t('dashboard')} title={t('notifications')}>
      <div style={{ display: 'grid', gap: '0.75rem' }}>
        {items.map((n) => (
          <div key={n._id} className="card">
            <strong>{n.title}</strong>
            <p className="text-muted" style={{ margin: '0.25rem 0' }}>{n.body}</p>
            <small>{new Date(n.createdAt).toLocaleString()}</small>
          </div>
        ))}
      </div>
    </DashboardShell>
  );
}
