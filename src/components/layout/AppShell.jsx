import { Bell, LogOut } from 'lucide-react';
import { Button } from '../ui/Button.jsx';
import { Logo } from './Logo.jsx';
import { logout } from '../../lib/auth.js';

const roleLabel = {
  admin: 'Admin',
  student: 'Student',
  coach: 'Pelatih',
  counselor: 'Guru BK',
  parent: 'Orang Tua'
};

export function AppShell({ user, title, description, children, navigation: customNavigation }) {
  const navigation = customNavigation || (user.role === 'admin'
    ? [['#overview', 'Overview'], ['#accounts', 'Tambah Akun'], ['#users', 'Semua Pengguna']]
    : [['#overview', 'Overview'], ['#assignments', 'Assignments'], ['#portfolio', 'Portfolio'], ['#status', 'Status']]);
  const currentPath = window.location.pathname;

  return (
    <div className="app-shell">
      <aside className="sidebar">
        <Logo />
        <nav className="sidebar-nav">
          {navigation.map(([href, label], index) => {
            const active = href.startsWith('/') ? currentPath === href : index === 0;
            return <a key={href} href={href} className={active ? 'active' : ''}>{label}</a>;
          })}
        </nav>
        <div className="sidebar-card">
          <span className="eyebrow"><span />Akun aktif</span>
          <strong>{user.name}</strong>
          <p>{roleLabel[user.role]}</p>
        </div>
      </aside>

      <main className="main-panel">
        <header className="topbar">
          <div>
            <p className="eyebrow"><span />{roleLabel[user.role]} Dashboard</p>
            <h1>{title}</h1>
            <p>{description}</p>
          </div>
          <div className="topbar-actions">
            <button className="icon-button" title="Notifications" aria-label="Notifications"><Bell size={18} /></button>
            <Button variant="ghost" size="sm" onClick={logout}><LogOut size={15} /> Keluar</Button>
          </div>
        </header>
        {children}
      </main>
    </div>
  );
}
