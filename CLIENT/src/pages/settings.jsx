import React, { useState } from 'react';
import Sidebar from '../component/sidebar';
import Navbar from '../component/navbar';
import { useAuth } from '../context/authcontext';
import { useNavigate } from 'react-router-dom';

const API = import.meta.env.VITE_API_URL || 'http://localhost:5000';

const LockIcon = () => (
  <svg width="16" height="16" viewBox="0 0 16 16" fill="none">
    <rect x="2" y="7" width="12" height="8" rx="1.5" stroke="var(--green)" strokeWidth="1.5" />
    <path d="M5 7V5a3 3 0 016 0v2" stroke="var(--green)" strokeWidth="1.5" strokeLinecap="round" />
    <circle cx="8" cy="11" r="1.2" fill="var(--green)" />
  </svg>
);
const KeyIcon = () => (
  <svg width="16" height="16" viewBox="0 0 16 16" fill="none">
    <circle cx="6" cy="7" r="4" stroke="var(--green)" strokeWidth="1.5" />
    <path d="M9 9l5 5M12 12l1.5-1.5" stroke="var(--green)" strokeWidth="1.5" strokeLinecap="round" />
  </svg>
);
const ShieldIcon = () => (
  <svg width="16" height="16" viewBox="0 0 16 16" fill="none">
    <path d="M8 1L1.5 3.5v5C1.5 12.1 4.4 15 8 15.5c3.6-.5 6.5-3.4 6.5-7V3.5L8 1z" stroke="var(--green)" strokeWidth="1.5" strokeLinejoin="round" />
    <path d="M5.5 8l2 2 3-3" stroke="var(--green)" strokeWidth="1.5" strokeLinecap="round" strokeLinejoin="round" />
  </svg>
);

export default function Settings() {
  const { user, login, logout } = useAuth();
  const navigate = useNavigate();
  const [confirmLogout, setConfirmLogout] = useState(false);

  // Profile edit state
  const [editingProfile, setEditingProfile] = useState(false);
  const [profileForm, setProfileForm] = useState({ name: user?.name || '', email: user?.email || '' });
  const [profileMsg, setProfileMsg] = useState({ text: '', type: '' });
  const [profileSaving, setProfileSaving] = useState(false);

  // Password change state
  const [editingPw, setEditingPw] = useState(false);
  const [pwForm, setPwForm] = useState({ currentPassword: '', newPassword: '', confirm: '' });
  const [pwMsg, setPwMsg] = useState({ text: '', type: '' });
  const [pwSaving, setPwSaving] = useState(false);

  const flash = (setter, text, type = 'success') => {
    setter({ text, type });
    setTimeout(() => setter({ text: '', type: '' }), 4000);
  };

  const handleLogout = () => { logout(); navigate('/login'); };

  const handleProfileSave = async (e) => {
    e.preventDefault();
    setProfileSaving(true);
    try {
      const res = await fetch(`${API}/api/users/profile`, {
        method: 'PUT',
        headers: {
          'Content-Type': 'application/json',
          Authorization: `Bearer ${user.token}`,
        },
        body: JSON.stringify({ name: profileForm.name, email: profileForm.email }),
      });
      const data = await res.json();
      if (!res.ok) throw new Error(data.message || 'Update failed');
      login(data); // update stored user data with new token
      flash(setProfileMsg, 'Profile updated successfully!');
      setEditingProfile(false);
    } catch (err) {
      flash(setProfileMsg, err.message, 'error');
    } finally {
      setProfileSaving(false);
    }
  };

  const handlePasswordSave = async (e) => {
    e.preventDefault();
    if (pwForm.newPassword !== pwForm.confirm) {
      return flash(setPwMsg, 'New passwords do not match', 'error');
    }
    if (pwForm.newPassword.length < 6) {
      return flash(setPwMsg, 'New password must be at least 6 characters', 'error');
    }
    setPwSaving(true);
    try {
      const res = await fetch(`${API}/api/users/profile`, {
        method: 'PUT',
        headers: {
          'Content-Type': 'application/json',
          Authorization: `Bearer ${user.token}`,
        },
        body: JSON.stringify({
          currentPassword: pwForm.currentPassword,
          newPassword: pwForm.newPassword,
        }),
      });
      const data = await res.json();
      if (!res.ok) throw new Error(data.message || 'Password update failed');
      login(data);
      flash(setPwMsg, 'Password changed successfully!');
      setEditingPw(false);
      setPwForm({ currentPassword: '', newPassword: '', confirm: '' });
    } catch (err) {
      flash(setPwMsg, err.message, 'error');
    } finally {
      setPwSaving(false);
    }
  };

  const securityFeatures = [
    {
      Icon: LockIcon,
      name: 'Encrypted Vault',
      desc: 'All passwords are encrypted with AES-256 before being stored in the database.',
      badge: 'Active',
      badgeClass: 'badge-green',
    },
    {
      Icon: KeyIcon,
      name: 'JWT Authentication',
      desc: 'Stateless token-based auth with a 7-day expiry and secure signing.',
      badge: 'Active',
      badgeClass: 'badge-green',
    },
    {
      Icon: ShieldIcon,
      name: 'Breach Detection',
      desc: 'Check passwords against the HaveIBeenPwned database of known breach data.',
      badge: 'Available',
      badgeClass: 'badge-green',
    },
  ];

  return (
    <div className="layout">
      <Sidebar />
      <main className="main-content">
        <Navbar title="Settings" />
        <div className="page-body">
          <div className="settings-body">

            {/* Profile */}
            <div className="s-section">
              <div style={{ display: 'flex', alignItems: 'center', justifyContent: 'space-between', marginBottom: '14px' }}>
                <div className="s-title" style={{ margin: 0 }}>Account Information</div>
                {!editingProfile && (
                  <button className="btn btn-ghost" style={{ fontSize: '12px', padding: '5px 12px' }} onClick={() => { setProfileForm({ name: user?.name || '', email: user?.email || '' }); setEditingProfile(true); }}>
                    Edit Profile
                  </button>
                )}
              </div>
              {profileMsg.text && <div className={`alert alert-${profileMsg.type}`} style={{ marginBottom: '12px' }}>{profileMsg.text}</div>}
              {!editingProfile ? (
                <div className="info-table">
                  {[
                    { label: 'Name', value: user?.name },
                    { label: 'Email', value: user?.email },
                    { label: 'Encryption', value: 'AES-256' },
                    { label: 'Authentication', value: 'JWT (7-day expiry)' },
                    { label: 'Password Hashing', value: 'bcrypt · salt rounds: 10' },
                  ].map((item, i) => (
                    <div key={i} className="info-row">
                      <span className="info-label">{item.label}</span>
                      <span className="info-val">{item.value}</span>
                    </div>
                  ))}
                </div>
              ) : (
                <form onSubmit={handleProfileSave} style={{ display: 'flex', flexDirection: 'column', gap: '12px' }}>
                  <div className="form-group">
                    <label className="form-label">Full Name</label>
                    <input className="form-input" value={profileForm.name} onChange={(e) => setProfileForm({ ...profileForm, name: e.target.value })} required />
                  </div>
                  <div className="form-group">
                    <label className="form-label">Email</label>
                    <input className="form-input" type="email" value={profileForm.email} onChange={(e) => setProfileForm({ ...profileForm, email: e.target.value })} required />
                  </div>
                  <div style={{ display: 'flex', gap: '10px' }}>
                    <button type="submit" className="btn btn-primary" disabled={profileSaving}>{profileSaving ? 'Saving...' : 'Save Changes'}</button>
                    <button type="button" className="btn btn-ghost" onClick={() => setEditingProfile(false)}>Cancel</button>
                  </div>
                </form>
              )}
            </div>

            {/* Change Password */}
            <div className="s-section">
              <div style={{ display: 'flex', alignItems: 'center', justifyContent: 'space-between', marginBottom: '14px' }}>
                <div className="s-title" style={{ margin: 0 }}>Change Password</div>
                {!editingPw && (
                  <button className="btn btn-ghost" style={{ fontSize: '12px', padding: '5px 12px' }} onClick={() => setEditingPw(true)}>
                    Change Password
                  </button>
                )}
              </div>
              {pwMsg.text && <div className={`alert alert-${pwMsg.type}`} style={{ marginBottom: '12px' }}>{pwMsg.text}</div>}
              {editingPw && (
                <form onSubmit={handlePasswordSave} style={{ display: 'flex', flexDirection: 'column', gap: '12px' }}>
                  <div className="form-group">
                    <label className="form-label">Current Password</label>
                    <input className="form-input" type="password" value={pwForm.currentPassword} onChange={(e) => setPwForm({ ...pwForm, currentPassword: e.target.value })} required placeholder="Enter current password" />
                  </div>
                  <div className="form-group">
                    <label className="form-label">New Password</label>
                    <input className="form-input" type="password" value={pwForm.newPassword} onChange={(e) => setPwForm({ ...pwForm, newPassword: e.target.value })} required placeholder="Min. 6 characters" />
                  </div>
                  <div className="form-group">
                    <label className="form-label">Confirm New Password</label>
                    <input className="form-input" type="password" value={pwForm.confirm} onChange={(e) => setPwForm({ ...pwForm, confirm: e.target.value })} required placeholder="Repeat new password" />
                  </div>
                  <div style={{ display: 'flex', gap: '10px' }}>
                    <button type="submit" className="btn btn-primary" disabled={pwSaving}>{pwSaving ? 'Saving...' : 'Update Password'}</button>
                    <button type="button" className="btn btn-ghost" onClick={() => { setEditingPw(false); setPwForm({ currentPassword: '', newPassword: '', confirm: '' }); }}>Cancel</button>
                  </div>
                </form>
              )}
              {!editingPw && (
                <p style={{ fontSize: '13px', color: 'var(--text2)' }}>Keep your account secure by using a strong, unique password.</p>
              )}
            </div>

            {/* Security Features */}
            <div className="s-section">
              <div className="s-title">Security Features</div>
              <div className="sec-items">
                {securityFeatures.map(({ Icon, name, desc, badge, badgeClass }, i) => (
                  <div key={i} className="sec-item">
                    <div className="sec-icon-box"><Icon /></div>
                    <div className="sec-text">
                      <div className="sec-name">{name}</div>
                      <div className="sec-desc">{desc}</div>
                    </div>
                    <span className={`badge ${badgeClass}`}>{badge}</span>
                  </div>
                ))}
              </div>
            </div>

            {/* Danger Zone */}
            <div className="s-section danger">
              <div className="s-title">Session</div>
              <p style={{ fontSize: '13px', color: 'var(--text2)', marginBottom: '16px' }}>
                Logging out clears your local session. Your encrypted data remains securely stored on the server.
              </p>
              {!confirmLogout ? (
                <button className="btn btn-danger" onClick={() => setConfirmLogout(true)}>Sign Out</button>
              ) : (
                <div style={{ display: 'flex', alignItems: 'center', gap: '10px' }}>
                  <span style={{ fontSize: '13px', color: 'var(--text2)' }}>Are you sure?</span>
                  <button className="btn btn-danger" onClick={handleLogout}>Yes, sign out</button>
                  <button className="btn btn-ghost" onClick={() => setConfirmLogout(false)}>Cancel</button>
                </div>
              )}
            </div>

          </div>
        </div>
      </main>
    </div>
  );
}
