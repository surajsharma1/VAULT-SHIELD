import React from 'react';
import { NavLink, useNavigate } from 'react-router-dom';
import { useAuth } from '../context/authcontext';

const ShieldIcon = () => (
  <svg viewBox="0 0 18 18" fill="none" xmlns="http://www.w3.org/2000/svg">
    <path d="M9 1.5L2.5 4v5.5C2.5 13.2 5.3 16.3 9 17c3.7-.7 6.5-3.8 6.5-7.5V4L9 1.5z" fill="#000" />
    <path d="M6.5 9l2 2 3-3" stroke="#fff" strokeWidth="1.5" strokeLinecap="round" strokeLinejoin="round" />
  </svg>
);

const IconDash = () => (
  <svg className="nav-icon" viewBox="0 0 16 16" fill="none">
    <rect x="1" y="1" width="6" height="6" rx="1.5" fill="currentColor" />
    <rect x="9" y="1" width="6" height="6" rx="1.5" fill="currentColor" opacity=".45" />
    <rect x="1" y="9" width="6" height="6" rx="1.5" fill="currentColor" opacity=".45" />
    <rect x="9" y="9" width="6" height="6" rx="1.5" fill="currentColor" opacity=".45" />
  </svg>
);
const IconVault = () => (
  <svg className="nav-icon" viewBox="0 0 16 16" fill="none">
    <rect x="2" y="6" width="12" height="9" rx="1.5" stroke="currentColor" strokeWidth="1.5" />
    <path d="M5 6V4.5a3 3 0 016 0V6" stroke="currentColor" strokeWidth="1.5" strokeLinecap="round" />
    <circle cx="8" cy="10.5" r="1.5" fill="currentColor" />
  </svg>
);
const IconShield = () => (
  <svg className="nav-icon" viewBox="0 0 16 16" fill="none">
    <path d="M8 1L1.5 3.5v5C1.5 12.1 4.4 15 8 15.5c3.6-.5 6.5-3.4 6.5-7V3.5L8 1z" stroke="currentColor" strokeWidth="1.5" strokeLinejoin="round" />
    <path d="M5.5 8l2 2 3-3" stroke="currentColor" strokeWidth="1.5" strokeLinecap="round" strokeLinejoin="round" />
  </svg>
);
const IconPw = () => (
  <svg className="nav-icon" viewBox="0 0 16 16" fill="none">
    <circle cx="4" cy="8" r="1.5" fill="currentColor" />
    <circle cx="8" cy="8" r="1.5" fill="currentColor" />
    <circle cx="12" cy="8" r="1.5" fill="currentColor" />
  </svg>
);
const IconIP = () => (
  <svg className="nav-icon" viewBox="0 0 16 16" fill="none">
    <circle cx="8" cy="8" r="6.5" stroke="currentColor" strokeWidth="1.5" />
    <path d="M1.5 8h13M8 1.5a10 10 0 000 13M8 1.5a10 10 0 010 13" stroke="currentColor" strokeWidth="1.2" />
  </svg>
);
const IconDNS = () => (
  <svg className="nav-icon" viewBox="0 0 16 16" fill="none">
    <rect x="1" y="2" width="14" height="4" rx="1" stroke="currentColor" strokeWidth="1.5" />
    <rect x="1" y="10" width="14" height="4" rx="1" stroke="currentColor" strokeWidth="1.5" />
    <circle cx="12.5" cy="4" r="1" fill="currentColor" />
    <circle cx="12.5" cy="12" r="1" fill="currentColor" />
  </svg>
);
const IconPort = () => (
  <svg className="nav-icon" viewBox="0 0 16 16" fill="none">
    <rect x="1" y="3" width="14" height="10" rx="1.5" stroke="currentColor" strokeWidth="1.5" />
    <path d="M5 8h6M8 5v6" stroke="currentColor" strokeWidth="1.5" strokeLinecap="round" />
  </svg>
);
const IconSSL = () => (
  <svg className="nav-icon" viewBox="0 0 16 16" fill="none">
    <rect x="4" y="7" width="8" height="7" rx="1" stroke="currentColor" strokeWidth="1.5" />
    <path d="M6 7V5a2 2 0 014 0v2" stroke="currentColor" strokeWidth="1.5" strokeLinecap="round" />
  </svg>
);
const IconHeader = () => (
  <svg className="nav-icon" viewBox="0 0 16 16" fill="none">
    <path d="M1 4h14M1 8h10M1 12h6" stroke="currentColor" strokeWidth="1.5" strokeLinecap="round" />
  </svg>
);
const IconHash = () => (
  <svg className="nav-icon" viewBox="0 0 16 16" fill="none">
    <path d="M6 2l-2 12M12 2l-2 12M2 6h12M2 10h12" stroke="currentColor" strokeWidth="1.5" strokeLinecap="round" />
  </svg>
);
const IconSettings = () => (
  <svg className="nav-icon" viewBox="0 0 16 16" fill="none">
    <circle cx="8" cy="8" r="2.5" stroke="currentColor" strokeWidth="1.5" />
    <path d="M8 1v1.5M8 13.5V15M1 8h1.5M13.5 8H15M3.05 3.05l1.06 1.06M11.89 11.89l1.06 1.06M3.05 12.95l1.06-1.06M11.89 4.11l1.06-1.06" stroke="currentColor" strokeWidth="1.5" strokeLinecap="round" />
  </svg>
);
const IconLogout = () => (
  <svg width="14" height="14" viewBox="0 0 16 16" fill="none">
    <path d="M6 14H3a1 1 0 01-1-1V3a1 1 0 011-1h3M11 11l3-3-3-3M14 8H6" stroke="currentColor" strokeWidth="1.5" strokeLinecap="round" strokeLinejoin="round" />
  </svg>
);

const coreLinks = [
  { to: '/dashboard', label: 'Dashboard', Icon: IconDash },
  { to: '/vault', label: 'Password Vault', Icon: IconVault },
  { to: '/phishing', label: 'Phishing Check', Icon: IconShield },
  { to: '/password-strength', label: 'Password Strength', Icon: IconPw },
];

const toolLinks = [
  { to: '/ip-lookup', label: 'IP Lookup', Icon: IconIP },
  { to: '/dns', label: 'DNS Lookup', Icon: IconDNS },
  { to: '/whois', label: 'WHOIS Lookup', Icon: IconIP },
  { to: '/ports', label: 'Port Scanner', Icon: IconPort },
  { to: '/ssl', label: 'SSL Checker', Icon: IconSSL },
  { to: '/headers', label: 'Header Analyzer', Icon: IconHeader },
  { to: '/hash', label: 'File Hash Checker', Icon: IconHash },
];

export default function Sidebar() {
  const { logout, user } = useAuth();
  const navigate = useNavigate();

  const handleLogout = () => { logout(); navigate('/login'); };
  const initials = user?.name?.[0]?.toUpperCase() || '?';

  return (
    <aside className="sidebar">
      <div className="sidebar-brand">
        <div className="brand-mark"><ShieldIcon /></div>
        <div className="brand-name">Vault<span>Shield</span></div>
      </div>

      <div className="sidebar-user">
        <div className="avatar">{initials}</div>
        <div>
          <div className="user-name">{user?.name}</div>
          <div className="user-email">{user?.email}</div>
        </div>
      </div>

      <nav className="sidebar-nav">
        <div className="nav-section-label">Main</div>
        {coreLinks.map(({ to, label, Icon }) => (
          <NavLink
            key={to}
            to={to}
            className={({ isActive }) => `nav-link${isActive ? ' active' : ''}`}
          >
            <Icon />
            {label}
          </NavLink>
        ))}

        <div className="nav-section-label" style={{ marginTop: '8px' }}>Security Tools</div>
        {toolLinks.map(({ to, label, Icon }) => (
          <NavLink
            key={to}
            to={to}
            className={({ isActive }) => `nav-link${isActive ? ' active' : ''}`}
          >
            <Icon />
            {label}
          </NavLink>
        ))}

        <NavLink
          to="/settings"
          className={({ isActive }) => `nav-link${isActive ? ' active' : ''}`}
          style={{ marginTop: '8px' }}
        >
          <IconSettings />
          Settings
        </NavLink>
      </nav>

      <div className="sidebar-foot">
        <button className="logout-btn" onClick={handleLogout}>
          <IconLogout /> Logout
        </button>
      </div>
    </aside>
  );
}
