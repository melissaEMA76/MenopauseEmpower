import { NavLink, Outlet } from 'react-router-dom';
import { useAuth } from '../lib/auth.jsx';
import { hasAccess } from '../lib/api.js';
import { demoMode } from '../lib/supabase.js';
import { config } from '../config.js';

const memberLinks = [
  { to: '/app', label: 'Today' },
  { to: '/trends', label: 'Trends' },
  { to: '/learn', label: 'Learn' },
  { to: '/clinic', label: 'Clinic' },
  { to: '/account', label: 'Account' },
];

export default function Layout() {
  const { profile } = useAuth();
  const member = hasAccess(profile);
  const links = member ? memberLinks : [{ to: '/account', label: 'Account' }];

  return (
    <div className="shell">
      {demoMode && <DemoBanner />}
      <header className="topbar">
        <NavLink to={member ? '/app' : '/'} className="brand">{config.appName}</NavLink>
        <nav className="topnav" aria-label="Main">
          {links.map((l) => (
            <NavLink key={l.to} to={l.to} className="topnav-link">{l.label}</NavLink>
          ))}
        </nav>
      </header>
      <main className="content">
        <Outlet />
      </main>
      {member && (
        <nav className="tabbar" aria-label="Main">
          {memberLinks.map((l) => (
            <NavLink key={l.to} to={l.to} className="tab">{l.label}</NavLink>
          ))}
        </nav>
      )}
    </div>
  );
}

export function DemoBanner() {
  return (
    <div className="demo-banner" role="note">
      Preview mode: nothing is charged and data stays on this device.
    </div>
  );
}
