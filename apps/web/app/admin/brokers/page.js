'use client';

import { useEffect, useState } from 'react';
import { DashboardShell } from '../../../components/DashboardShell';
import { api } from '../../../lib/api';
import { useI18n } from '../../../lib/i18n';

export default function AdminBrokersPage() {
  const { t } = useI18n();
  const [users, setUsers] = useState([]);
  const [form, setForm] = useState({ name: '', email: '', password: '', phone: '', whatsapp: '', role: 'broker' });

  async function load() {
    setUsers(await api('/auth/users'));
  }

  useEffect(() => { load(); }, []);

  async function create(e) {
    e.preventDefault();
    await api('/auth/users', { method: 'POST', body: JSON.stringify(form) });
    setForm({ name: '', email: '', password: '', phone: '', whatsapp: '', role: 'broker' });
    await load();
  }

  const nav = [
    { href: '/admin/products', label: t('products') },
    { href: '/admin/regions', label: t('regions') },
    { href: '/admin/brokers', label: t('brokers') },
    { href: '/admin/notifications', label: t('notifications') },
  ];

  return (
    <DashboardShell nav={nav} kicker={t('dashboard')} title={t('brokers')}>
      <h3 className="section-title">{t('createBroker')}</h3>
      <form onSubmit={create} className="card form-grid" style={{ marginBottom: '1.5rem' }}>
        <input className="input" placeholder={t('name')} value={form.name} onChange={(e) => setForm({ ...form, name: e.target.value })} />
        <input className="input" placeholder={t('email')} type="email" value={form.email} onChange={(e) => setForm({ ...form, email: e.target.value })} required />
        <input className="input" placeholder={t('password')} type="password" value={form.password} onChange={(e) => setForm({ ...form, password: e.target.value })} required />
        <input className="input" placeholder={t('phone')} value={form.phone} onChange={(e) => setForm({ ...form, phone: e.target.value })} />
        <input className="input" placeholder={t('whatsapp')} value={form.whatsapp} onChange={(e) => setForm({ ...form, whatsapp: e.target.value })} />
        <button className="btn btn-primary" type="submit">{t('createBroker')}</button>
      </form>

      <table className="table">
        <thead>
          <tr>
            <th>{t('name')}</th>
            <th>{t('email')}</th>
            <th>{t('role')}</th>
            <th>{t('phone')}</th>
          </tr>
        </thead>
        <tbody>
          {users.map((u) => (
            <tr key={u.id}>
              <td>{u.name}</td>
              <td>{u.email}</td>
              <td>{u.role}</td>
              <td>{u.phone}</td>
            </tr>
          ))}
        </tbody>
      </table>
    </DashboardShell>
  );
}
