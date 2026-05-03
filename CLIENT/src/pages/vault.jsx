import React, { useEffect, useState } from 'react';
import Sidebar from '../component/sidebar';
import Navbar from '../component/navbar';
import PasswordCard from '../component/passwordcard';
import { useAuth } from '../context/authcontext';
import {
  fetchPasswords,
  addPasswordApi,
  updatePasswordApi,
  deletePasswordApi,
  checkBreachApi,
} from '../services/vaultservices';

const EMPTY_FORM = { siteName: '', siteUrl: '', username: '', password: '', notes: '' };

const generatePassword = (len = 16) => {
  const chars = 'ABCDEFGHIJKLMNOPQRSTUVWXYZabcdefghijklmnopqrstuvwxyz0123456789!@#$%^&*()_+';
  return Array.from({ length: len }, () => chars[Math.floor(Math.random() * chars.length)]).join('');
};

const CloseIcon = () => (
  <svg width="16" height="16" viewBox="0 0 16 16" fill="none">
    <path d="M4 4l8 8M12 4l-8 8" stroke="currentColor" strokeWidth="1.5" strokeLinecap="round" />
  </svg>
);
const SearchIcon = () => (
  <svg width="14" height="14" viewBox="0 0 16 16" fill="none">
    <circle cx="6.5" cy="6.5" r="5" stroke="currentColor" strokeWidth="1.5" />
    <path d="M10.5 10.5l3 3" stroke="currentColor" strokeWidth="1.5" strokeLinecap="round" />
  </svg>
);

export default function Vault() {
  const { user } = useAuth();
  const [passwords, setPasswords] = useState([]);
  const [loading, setLoading] = useState(true);
  const [showModal, setShowModal] = useState(false);
  const [form, setForm] = useState(EMPTY_FORM);
  const [editId, setEditId] = useState(null);
  const [search, setSearch] = useState('');
  const [message, setMessage] = useState({ text: '', type: '' });
  const [breachResult, setBreachResult] = useState(null);
  const [saving, setSaving] = useState(false);

  const load = async () => {
    try {
      const data = await fetchPasswords(user.token);
      setPasswords(data);
    } catch (e) {
      console.error(e);
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => { load(); }, []);

  const flash = (text, type = 'success') => {
    setMessage({ text, type });
    setTimeout(() => setMessage({ text: '', type: '' }), 3000);
  };

  const openAdd = () => {
    setForm(EMPTY_FORM);
    setEditId(null);
    setShowModal(true);
  };
  const openEdit = (entry) => {
    setForm({ ...entry });
    setEditId(entry._id);
    setShowModal(true);
  };
  const closeModal = () => { setShowModal(false); setBreachResult(null); };

  const handleSubmit = async (e) => {
    e.preventDefault();
    setSaving(true);
    try {
      if (editId) {
        await updatePasswordApi(user.token, editId, form);
        flash('Password updated!');
      } else {
        await addPasswordApi(user.token, form);
        flash('Password added!');
      }
      closeModal();
      load();
    } catch (err) {
      flash(err.message, 'error');
    } finally {
      setSaving(false);
    }
  };

  const handleDelete = async (id) => {
    if (!window.confirm('Delete this password entry?')) return;
    try {
      await deletePasswordApi(user.token, id);
      flash('Entry deleted.');
      load();
    } catch (err) {
      flash(err.message, 'error');
    }
  };

  const handleBreachCheck = async (password) => {
    setBreachResult(null);
    try {
      const result = await checkBreachApi(user.token, password);
      setBreachResult(result);
    } catch (e) {
      setBreachResult({ error: e.message });
    }
  };

  const filtered = passwords.filter((p) =>
    p.siteName.toLowerCase().includes(search.toLowerCase()) ||
    p.username.toLowerCase().includes(search.toLowerCase())
  );

  return (
    <div className="layout">
      <Sidebar />
      <main className="main-content">
        <Navbar title="Password Vault" />
        <div className="page-body">

          {message.text && (
            <div className={`alert alert-${message.type}`}>
              {message.text}
              <button className="alert-close" onClick={() => setMessage({ text: '', type: '' })}>✕</button>
            </div>
          )}

          {breachResult && (
            <div className={`alert ${breachResult.error ? 'alert-error' : breachResult.breached ? 'alert-error' : 'alert-success'}`}>
              {breachResult.error
                ? `Error: ${breachResult.error}`
                : breachResult.breached
                  ? `⚠️ This password appeared in ${breachResult.count?.toLocaleString() || 'multiple'} data breaches — change it immediately!`
                  : '✅ Great news — this password was not found in any known data breaches.'}
              <button className="alert-close" onClick={() => setBreachResult(null)}>✕</button>
            </div>
          )}

          <div className="vault-toolbar">
            <div className="search-wrap">
              <span className="search-icon"><SearchIcon /></span>
              <input
                className="form-input"
                placeholder="Search passwords..."
                value={search}
                onChange={(e) => setSearch(e.target.value)}
              />
            </div>
            <button className="btn btn-primary" onClick={openAdd}>+ Add Password</button>
          </div>

          {loading ? (
            <div className="loading-text">Loading your vault...</div>
          ) : filtered.length === 0 ? (
            <div className="empty-state">
              <div className="empty-icon">🔐</div>
              <p>{search ? 'No passwords match your search.' : 'Your vault is empty. Add your first password!'}</p>
            </div>
          ) : (
            <div className="pw-grid">
              {filtered.map((entry) => (
                <PasswordCard
                  key={entry._id}
                  entry={entry}
                  onEdit={openEdit}
                  onDelete={handleDelete}
                  onBreachCheck={handleBreachCheck}
                />
              ))}
            </div>
          )}
        </div>

        {showModal && (
          <div className="modal-overlay" onClick={closeModal}>
            <div className="modal" onClick={(e) => e.stopPropagation()}>
              <div className="modal-head">
                <h3 className="modal-title">{editId ? 'Edit Password' : 'Add Password'}</h3>
                <button className="btn-icon" onClick={closeModal}><CloseIcon /></button>
              </div>
              <form onSubmit={handleSubmit} className="modal-body">
                <div className="form-row">
                  <div className="form-group">
                    <label className="form-label">Site Name *</label>
                    <input
                      className="form-input"
                      value={form.siteName}
                      onChange={(e) => setForm({ ...form, siteName: e.target.value })}
                      placeholder="e.g. Google"
                      required
                    />
                  </div>
                  <div className="form-group">
                    <label className="form-label">Site URL</label>
                    <input
                      className="form-input"
                      value={form.siteUrl}
                      onChange={(e) => setForm({ ...form, siteUrl: e.target.value })}
                      placeholder="https://google.com"
                    />
                  </div>
                </div>
                <div className="form-group">
                  <label className="form-label">Username / Email *</label>
                  <input
                    className="form-input"
                    value={form.username}
                    onChange={(e) => setForm({ ...form, username: e.target.value })}
                    placeholder="your@email.com"
                    required
                  />
                </div>
                <div className="form-group">
                  <label className="form-label">Password *</label>
                  <div className="pw-input-row">
                    <input
                      className="form-input"
                      type="text"
                      value={form.password}
                      onChange={(e) => setForm({ ...form, password: e.target.value })}
                      placeholder="Enter or generate a password"
                      required
                    />
                    <button
                      type="button"
                      className="btn btn-ghost"
                      onClick={() => setForm({ ...form, password: generatePassword() })}
                    >
                      Generate
                    </button>
                  </div>
                </div>
                <div className="form-group">
                  <label className="form-label">Notes</label>
                  <textarea
                    className="form-input"
                    value={form.notes}
                    onChange={(e) => setForm({ ...form, notes: e.target.value })}
                    placeholder="Optional notes..."
                    rows={2}
                  />
                </div>
                <div className="modal-foot">
                  <button type="button" className="btn btn-ghost" onClick={closeModal}>Cancel</button>
                  <button type="submit" className="btn btn-primary" disabled={saving}>
                    {saving ? 'Saving...' : editId ? 'Update' : 'Save'}
                  </button>
                </div>
              </form>
            </div>
          </div>
        )}
      </main>
    </div>
  );
}
