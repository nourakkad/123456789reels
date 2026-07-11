'use client';

import Link from 'next/link';
import { ThemePicker } from './ThemePicker';
import { useRouter, usePathname } from 'next/navigation';
import { useEffect } from 'react';
import { useAuth } from '../lib/auth';
import { useI18n } from '../lib/i18n';

export function DashboardShell({ children, nav, kicker, title, subtitle }) {
  const { user, loading, logout } = useAuth();
  const { t, dir, locale, setLocale } = useI18n();
  const router = useRouter();
  const pathname = usePathname();

  useEffect(() => {
    if (!loading && !user) router.replace('/login');
  }, [user, loading, router]);

  if (loading || !user) {
    return (
      <div style={{ minHeight: '100vh', display: 'grid', placeItems: 'center' }} className="text-muted">
        Loading...
      </div>
    );
  }

  return (
    <div dir={dir} style={{ minHeight: '100vh', background: 'var(--bg)' }}>
      <header className="shell-header" style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', gap: '1rem', flexWrap: 'wrap' }}>
        <div style={{ display: 'flex', gap: '1rem', alignItems: 'center', flexWrap: 'wrap' }}>
          <strong className="shell-brand">{t('appName')}</strong>
          <nav style={{ display: 'flex', gap: '0.35rem', flexWrap: 'wrap' }}>
            {nav.map((item) => {
              const active = pathname === item.href;
              return (
                <Link
                  key={item.href}
                  href={item.href}
                  className={`shell-nav-link${active ? ' shell-nav-link-active' : ''}`}
                >
                  {item.label}
                </Link>
              );
            })}
          </nav>
        </div>
        <div style={{ display: 'flex', gap: '0.75rem', alignItems: 'center', flexWrap: 'wrap' }}>
          <ThemePicker />
          <select className="input" style={{ width: 'auto', padding: '0.5rem 0.75rem' }} value={locale} onChange={(e) => setLocale(e.target.value)}>
            <option value="ar">عربي</option>
            <option value="en">EN</option>
          </select>
          <span className="text-muted">{user.name || user.email}</span>
          <button className="btn btn-ghost" type="button" onClick={() => { logout(); router.push('/login'); }}>
            {t('logout')}
          </button>
        </div>
      </header>
      <main style={{ padding: '1.5rem', maxWidth: 1200, margin: '0 auto' }}>
        {(kicker || title || subtitle) && (
          <section className="hero">
            {kicker ? <div className="kicker">{kicker}</div> : null}
            {title ? <h1 className="page-title">{title}</h1> : null}
            {subtitle ? <p className="page-subtitle">{subtitle}</p> : null}
          </section>
        )}
        {children}
      </main>
    </div>
  );
}
