import React, { useEffect, useState } from 'react';
import Sidebar from '../component/sidebar';
import Navbar from '../component/navbar';
import { useAuth } from '../context/authcontext';
import { fetchPasswords } from '../services/vaultservices';
import { Link } from 'react-router-dom';

const tips = [
  { title: 'Use unique passwords', desc: 'Never reuse the same password across different sites.' },
  { title: 'Enable 2-factor auth', desc: '2FA adds a critical second layer of protection to your accounts.' },
  { title: 'Spot phishing links', desc: 'Always inspect URLs carefully before entering your credentials.' },
  { title: 'Rotate passwords regularly', desc: 'Update important passwords every 3–6 months.' },
];

const isWeak = (pw) => {
  let score = 0;
  if (pw.length >= 8) score++;
  if (/[A-Z]/.test(pw)) score++;
  if (/[a-z]/.test(pw)) score++;
  if (/[0-9]/.test(pw)) score++;
  if (/[^A-Za-z0-9]/.test(pw)) score++;
  return score < 3;
};

export default function Dashboard() {
  const { user } = useAuth();
  const [passwords, setPasswords] = useState([]);
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    fetchPasswords(user.token)
      .then(setPasswords)
      .catch(console.error)
      .finally(() => setLoading(false));
  }, [user.token]);

  const firstName = user?.name?.split(' ')[0] || 'User';
  const weakCount = passwords.filter((p) => isWeak(p.password || '')).length;
  const recentlyAdded = passwords.filter((p) => {
    const diff = Date.now() - new Date(p.createdAt).getTime();
    return diff < 7 * 24 * 60 * 60 * 1000;
  }).length;

  const tools = [
    { label: 'Phishing Checker', to: '/phishing', emoji: '🎣', desc: 'Scan URLs for phishing threats' },
    { label: 'Password Strength', to: '/password-strength', emoji: '💪', desc: 'Test password security' },
    { label: 'IP Lookup', to: '/ip-lookup', emoji: '🌐', desc: 'Geolocate any IP address' },
    { label: 'DNS Lookup', to: '/dns', emoji: '🔍', desc: 'Query DNS records' },
    { label: 'WHOIS Lookup', to: '/whois', emoji: '📋', desc: 'Domain registration info' },
    { label: 'Port Scanner', to: '/ports', emoji: '🔌', desc: 'Scan open ports on a host' },
    { label: 'SSL Checker', to: '/ssl', emoji: '🔒', desc: 'Verify SSL certificates' },
    { label: 'Header Analyzer', to: '/headers', emoji: '📡', desc: 'Inspect HTTP response headers' },
    { label: 'File Hash Checker', to: '/hash', emoji: '#️⃣', desc: 'Generate MD5/SHA hashes' },
  ];

  return (
    <div className="layout">
      <Sidebar />
      <main className="main-content">
        <Navbar title="Dashboard" />
        <div className="page-body">

          <div className="welcome-banner">
            <h2>Welcome back, {firstName}! 👋</h2>
            <p>Your digital security hub — all in one place.</p>
          </div>

          <div className="stats-grid">
            <div className="stat-card">
              <div className="stat-label">Saved Passwords</div>
              <div className="stat-val">{loading ? '—' : passwords.length}</div>
              <div className="stat-sub">Encrypted vault</div>
            </div>
            <div className="stat-card" style={{ borderColor: weakCount > 0 ? 'rgba(255,176,32,0.3)' : undefined }}>
              <div className="stat-label">Weak Passwords</div>
              <div className="stat-val" style={{ color: weakCount > 0 ? 'var(--amber)' : 'var(--green)' }}>
                {loading ? '—' : weakCount}
              </div>
              <div className="stat-sub">{weakCount > 0 ? 'Need attention' : 'All looking strong'}</div>
            </div>
            <div className="stat-card">
              <div className="stat-label">Added This Week</div>
              <div className="stat-val">{loading ? '—' : recentlyAdded}</div>
              <div className="stat-sub">New entries (7 days)</div>
            </div>
          </div>

          <div className="section-head" style={{ marginBottom: '12px' }}>Security Tools</div>
          <div style={{ display: 'grid', gridTemplateColumns: 'repeat(auto-fill, minmax(200px, 1fr))', gap: '10px', marginBottom: '28px' }}>
            {tools.map(({ label, to, emoji, desc }) => (
              <Link key={to} to={to} style={{ textDecoration: 'none' }}>
                <div style={{
                  background: 'var(--surface)',
                  border: '1px solid var(--border)',
                  borderRadius: 'var(--radius)',
                  padding: '14px',
                  transition: 'border-color 0.15s, background 0.15s',
                  cursor: 'pointer',
                }}
                  onMouseEnter={(e) => { e.currentTarget.style.borderColor = 'rgba(0,217,126,0.35)'; e.currentTarget.style.background = 'var(--surface2)'; }}
                  onMouseLeave={(e) => { e.currentTarget.style.borderColor = 'var(--border)'; e.currentTarget.style.background = 'var(--surface)'; }}
                >
                  <div style={{ fontSize: '20px', marginBottom: '6px' }}>{emoji}</div>
                  <div style={{ fontSize: '13px', fontWeight: 700, marginBottom: '3px' }}>{label}</div>
                  <div style={{ fontSize: '11px', color: 'var(--text2)' }}>{desc}</div>
                </div>
              </Link>
            ))}
          </div>

          <div className="section-head">Security Tips</div>
          <div className="tips-grid">
            {tips.map((tip, i) => (
              <div key={i} className="tip-card">
                <div className="tip-dot" />
                <div>
                  <div className="tip-title">{tip.title}</div>
                  <div className="tip-desc">{tip.desc}</div>
                </div>
              </div>
            ))}
          </div>

        </div>
      </main>
    </div>
  );
}
