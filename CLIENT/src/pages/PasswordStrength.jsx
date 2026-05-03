import React, { useState } from 'react';
import Sidebar from '../component/sidebar';
import Navbar from '../component/navbar';
import { useAuth } from '../context/authcontext';
import { checkPasswordStrengthApi } from '../services/securityservices';

const clientStrength = (pw) => {
  const checks = {
    length: pw.length >= 12,
    uppercase: /[A-Z]/.test(pw),
    lowercase: /[a-z]/.test(pw),
    number: /[0-9]/.test(pw),
    special: /[^A-Za-z0-9]/.test(pw),
    noCommon: !['password', '123456', 'qwerty', 'abc123', 'letmein'].includes(pw.toLowerCase()),
  };
  const score = Object.values(checks).filter(Boolean).length;
  const labels = { 0: 'Very Weak', 1: 'Very Weak', 2: 'Weak', 3: 'Fair', 4: 'Good', 5: 'Strong', 6: 'Very Strong' };
  const colors = { 0: '#ff4d6a', 1: '#ff4d6a', 2: '#ff4d6a', 3: '#ffb020', 4: '#facc15', 5: '#00d97e', 6: '#00d97e' };
  return { score, checks, label: labels[score], color: colors[score] };
};

export default function PasswordStrength() {
  const { user } = useAuth();
  const [input, setInput] = useState('');
  const [result, setResult] = useState(null);
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState('');
  const [show, setShow] = useState(false);

  const local = input ? clientStrength(input) : null;

  const handleSubmit = async () => {
    if (!input.trim()) return;
    setLoading(true);
    setError('');
    try {
      const data = await checkPasswordStrengthApi(user.token, input);
      setResult(data);
    } catch (e) {
      setError(e.message);
    } finally {
      setLoading(false);
    }
  };

  const checkLabels = {
    length: 'At least 12 characters',
    uppercase: 'Contains uppercase letter',
    lowercase: 'Contains lowercase letter',
    number: 'Contains a number',
    special: 'Contains special character (!@#...)',
    noCommon: 'Not a commonly used password',
  };

  return (
    <div className="layout">
      <Sidebar />
      <main className="main-content">
        <Navbar title="Password Strength" />
        <div className="page-body">

          <div className="tool-card">
            <div className="tool-title">Password Strength Checker</div>
            <div className="tool-sub">Check how secure your password is — analysed locally first, then verified by the server.</div>
            <div className="tool-row">
              <input
                className="form-input"
                type={show ? 'text' : 'password'}
                value={input}
                onChange={(e) => { setInput(e.target.value); setResult(null); }}
                placeholder="Enter a password to analyse"
                onKeyDown={(e) => e.key === 'Enter' && handleSubmit()}
              />
              <button className="btn btn-ghost" onClick={() => setShow(!show)}>
                {show ? 'Hide' : 'Show'}
              </button>
              <button className="btn btn-primary" onClick={handleSubmit} disabled={loading || !input.trim()}>
                {loading ? 'Checking...' : 'Check'}
              </button>
            </div>

            {local && (
              <div style={{ marginTop: '20px' }}>
                <div style={{ display: 'flex', alignItems: 'center', justifyContent: 'space-between', marginBottom: '10px' }}>
                  <span style={{ fontSize: '13px', fontWeight: 600 }}>Strength</span>
                  <span style={{ fontSize: '13px', fontWeight: 700, color: local.color }}>{local.label}</span>
                </div>
                <div style={{ display: 'flex', gap: '4px', marginBottom: '16px' }}>
                  {[1, 2, 3, 4, 5, 6].map((i) => (
                    <div key={i} style={{
                      height: '5px', flex: 1, borderRadius: '3px',
                      background: i <= local.score ? local.color : 'var(--border)',
                      transition: 'background 0.3s',
                    }} />
                  ))}
                </div>
                <div style={{ display: 'grid', gridTemplateColumns: '1fr 1fr', gap: '8px' }}>
                  {Object.entries(local.checks).map(([key, passed]) => (
                    <div key={key} style={{ display: 'flex', alignItems: 'center', gap: '8px', fontSize: '12px' }}>
                      <span style={{ color: passed ? 'var(--green)' : 'var(--text3)', fontSize: '14px' }}>
                        {passed ? '✓' : '✗'}
                      </span>
                      <span style={{ color: passed ? 'var(--text)' : 'var(--text3)' }}>{checkLabels[key]}</span>
                    </div>
                  ))}
                </div>
              </div>
            )}
          </div>

          {error && <div className="alert alert-error">{error}</div>}

          {result && (
            <div className="result-card">
              <div className="section-head" style={{ marginBottom: '14px' }}>Server Analysis</div>
              <div className="result-grid">
                {Object.entries(result).map(([k, v]) => (
                  <div key={k} className="result-item">
                    <div className="result-key">{k.replace(/([A-Z])/g, ' $1').trim()}</div>
                    <div className="result-val">{typeof v === 'boolean' ? (v ? 'Yes' : 'No') : String(v)}</div>
                  </div>
                ))}
              </div>
            </div>
          )}
        </div>
      </main>
    </div>
  );
}
