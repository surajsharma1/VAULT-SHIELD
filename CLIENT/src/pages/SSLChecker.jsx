import React, { useState } from 'react';
import Sidebar from '../component/sidebar';
import Navbar from '../component/navbar';
import { useAuth } from '../context/authcontext';
import { sslCheckerApi } from '../services/securityservices';

export default function SSLChecker() {
  const { user } = useAuth();
  const [input, setInput] = useState('');
  const [result, setResult] = useState(null);
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState('');

  const handleSubmit = async () => {
    if (!input.trim()) return;
    setLoading(true);
    setResult(null);
    setError('');
    try {
      const domain = input.trim().replace(/^https?:\/\//, '').split('/')[0];
      const data = await sslCheckerApi(user.token, domain);
      setResult(data);
    } catch (e) {
      setError(e.message);
    } finally {
      setLoading(false);
    }
  };

  const daysLeft = result?.validTo
    ? Math.ceil((new Date(result.validTo) - new Date()) / (1000 * 60 * 60 * 24))
    : null;

  const daysColor = daysLeft === null ? 'var(--text)' : daysLeft > 60 ? 'var(--green)' : daysLeft > 14 ? 'var(--amber)' : 'var(--red)';

  return (
    <div className="layout">
      <Sidebar />
      <main className="main-content">
        <Navbar title="SSL Checker" />
        <div className="page-body">
          <div className="tool-card">
            <div className="tool-title">SSL Certificate Checker</div>
            <div className="tool-sub">Verify SSL certificate validity, issuer, expiry date, and more for any domain.</div>
            <div className="tool-row">
              <input
                className="form-input"
                value={input}
                onChange={(e) => { setInput(e.target.value); setResult(null); setError(''); }}
                placeholder="e.g. google.com"
                onKeyDown={(e) => e.key === 'Enter' && handleSubmit()}
              />
              <button className="btn btn-primary" onClick={handleSubmit} disabled={loading || !input.trim()}>
                {loading ? 'Checking...' : 'Check SSL'}
              </button>
            </div>
          </div>

          {error && <div className="alert alert-error">{error}</div>}

          {result && !result.sslEnabled && (
            <div className="alert alert-error">
              ❌ No SSL/TLS certificate found on this domain. {result.message || ''}
            </div>
          )}

          {result && result.sslEnabled && (
            <div className="result-card">
              <div style={{ display: 'flex', alignItems: 'center', gap: '10px', marginBottom: '18px' }}>
                <div className="section-head" style={{ margin: 0 }}>SSL Certificate — {input.replace(/^https?:\/\//, '').split('/')[0]}</div>
                {result.valid !== undefined && (
                  <span className={`badge ${result.valid ? 'badge-green' : 'badge-red'}`}>
                    {result.valid ? 'Valid' : 'Expired / Invalid'}
                  </span>
                )}
              </div>

              <div className="result-grid">
                {result.subject && (
                  <div className="result-item">
                    <div className="result-key">Subject / CN</div>
                    <div className="result-val">{result.subject}</div>
                  </div>
                )}
                {result.issuer && (
                  <div className="result-item">
                    <div className="result-key">Issued By</div>
                    <div className="result-val">{result.issuer}</div>
                  </div>
                )}
                {result.validFrom && (
                  <div className="result-item">
                    <div className="result-key">Valid From</div>
                    <div className="result-val">{new Date(result.validFrom).toLocaleDateString()}</div>
                  </div>
                )}
                {result.validTo && (
                  <div className="result-item">
                    <div className="result-key">Valid Until</div>
                    <div className="result-val" style={{ color: daysColor }}>
                      {new Date(result.validTo).toLocaleDateString()}
                      {daysLeft !== null && ` (${daysLeft} days)`}
                    </div>
                  </div>
                )}
                {result.protocol && (
                  <div className="result-item">
                    <div className="result-key">Protocol</div>
                    <div className="result-val">{result.protocol}</div>
                  </div>
                )}
                {result.keyBits && (
                  <div className="result-item">
                    <div className="result-key">Key Strength</div>
                    <div className="result-val">{result.keyBits} bits</div>
                  </div>
                )}
                {result.signatureAlgorithm && (
                  <div className="result-item">
                    <div className="result-key">Signature Algorithm</div>
                    <div className="result-val">{result.signatureAlgorithm}</div>
                  </div>
                )}
                {result.serialNumber && (
                  <div className="result-item">
                    <div className="result-key">Serial Number</div>
                    <div className="result-val" style={{ fontSize: '11px' }}>{result.serialNumber}</div>
                  </div>
                )}
              </div>

              {result.subjectAltNames && result.subjectAltNames.length > 0 && (
                <div style={{ marginTop: '16px' }}>
                  <div className="section-head" style={{ marginBottom: '8px' }}>Subject Alt Names (SANs)</div>
                  <div style={{ display: 'flex', flexWrap: 'wrap', gap: '6px' }}>
                    {result.subjectAltNames.map((name, i) => (
                      <span key={i} className="badge badge-gray">{name}</span>
                    ))}
                  </div>
                </div>
              )}
            </div>
          )}
        </div>
      </main>
    </div>
  );
}
