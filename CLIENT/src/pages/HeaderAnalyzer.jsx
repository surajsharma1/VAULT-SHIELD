import React, { useState } from 'react';
import Sidebar from '../component/sidebar';
import Navbar from '../component/navbar';
import { useAuth } from '../context/authcontext';
import { headerAnalyzerApi } from '../services/securityservices';

// Security-relevant headers and what to look for
const SECURITY_HEADERS = [
  'content-security-policy',
  'strict-transport-security',
  'x-content-type-options',
  'x-frame-options',
  'x-xss-protection',
  'referrer-policy',
  'permissions-policy',
  'cross-origin-opener-policy',
  'cross-origin-resource-policy',
];

const HEADER_DESCRIPTIONS = {
  'content-security-policy': 'Prevents XSS and data injection attacks',
  'strict-transport-security': 'Enforces HTTPS connections (HSTS)',
  'x-content-type-options': 'Prevents MIME type sniffing',
  'x-frame-options': 'Prevents clickjacking via iframes',
  'x-xss-protection': 'Legacy XSS filter (now mostly superseded by CSP)',
  'referrer-policy': 'Controls referrer information sent in requests',
  'permissions-policy': 'Controls access to browser features',
};

export default function HeaderAnalyzer() {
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
      const url = input.trim().startsWith('http') ? input.trim() : `https://${input.trim()}`;
      const data = await headerAnalyzerApi(user.token, url);
      setResult(data);
    } catch (e) {
      setError(e.message);
    } finally {
      setLoading(false);
    }
  };

  // normalise headers: server may return { headers: {...} } or flat object
  const getHeaders = (data) => {
    if (!data) return {};
    if (data.headers && typeof data.headers === 'object') return data.headers;
    return data;
  };

  const headers = getHeaders(result);
  const headerEntries = Object.entries(headers).filter(([k]) => k !== 'statusCode');
  const presentSecurity = SECURITY_HEADERS.filter((h) =>
    Object.keys(headers).some((k) => k.toLowerCase() === h)
  );
  const missingSecurity = SECURITY_HEADERS.filter((h) =>
    !Object.keys(headers).some((k) => k.toLowerCase() === h)
  );

  return (
    <div className="layout">
      <Sidebar />
      <main className="main-content">
        <Navbar title="Header Analyzer" />
        <div className="page-body">
          <div className="tool-card">
            <div className="tool-title">HTTP Header Analyzer</div>
            <div className="tool-sub">Inspect response headers for security misconfigurations and missing protections.</div>
            <div className="tool-row">
              <input
                className="form-input"
                value={input}
                onChange={(e) => { setInput(e.target.value); setResult(null); setError(''); }}
                placeholder="e.g. https://example.com"
                onKeyDown={(e) => e.key === 'Enter' && handleSubmit()}
              />
              <button className="btn btn-primary" onClick={handleSubmit} disabled={loading || !input.trim()}>
                {loading ? 'Fetching...' : 'Analyze'}
              </button>
            </div>
          </div>

          {error && <div className="alert alert-error">{error}</div>}

          {result && (
            <>
              {/* Security header overview */}
              <div className="result-card" style={{ marginBottom: '16px' }}>
                <div style={{ display: 'flex', alignItems: 'center', justifyContent: 'space-between', marginBottom: '14px' }}>
                  <div className="section-head" style={{ margin: 0 }}>Security Header Coverage</div>
                  <span style={{ fontSize: '12px', color: 'var(--text2)' }}>
                    {presentSecurity.length}/{SECURITY_HEADERS.length} present
                  </span>
                </div>
                <div style={{ display: 'flex', flexDirection: 'column', gap: '8px' }}>
                  {SECURITY_HEADERS.map((h) => {
                    const present = Object.keys(headers).some((k) => k.toLowerCase() === h);
                    return (
                      <div key={h} style={{ display: 'flex', alignItems: 'center', gap: '10px' }}>
                        <span style={{ color: present ? 'var(--green)' : 'var(--red)', fontSize: '13px', width: '16px', flexShrink: 0 }}>
                          {present ? '✓' : '✗'}
                        </span>
                        <div style={{ flex: 1 }}>
                          <div style={{ fontSize: '12px', fontFamily: 'var(--mono)', color: present ? 'var(--text)' : 'var(--text3)' }}>
                            {h}
                          </div>
                          {HEADER_DESCRIPTIONS[h] && (
                            <div style={{ fontSize: '11px', color: 'var(--text3)' }}>{HEADER_DESCRIPTIONS[h]}</div>
                          )}
                        </div>
                        <span className={`badge ${present ? 'badge-green' : 'badge-red'}`}>
                          {present ? 'Present' : 'Missing'}
                        </span>
                      </div>
                    );
                  })}
                </div>
              </div>

              {/* All headers */}
              <div className="result-card">
                <div className="section-head" style={{ marginBottom: '12px' }}>
                  All Response Headers
                  {headers.statusCode && (
                    <span className="badge badge-gray" style={{ marginLeft: '8px' }}>
                      Status: {headers.statusCode}
                    </span>
                  )}
                </div>
                {headerEntries.length === 0 ? (
                  <p style={{ color: 'var(--text2)', fontSize: '13px' }}>No headers returned.</p>
                ) : (
                  <div>
                    {headerEntries.map(([key, val]) => (
                      <div key={key} className="header-row">
                        <div className="header-key">{key}</div>
                        <div className="header-val">{Array.isArray(val) ? val.join('; ') : String(val)}</div>
                      </div>
                    ))}
                  </div>
                )}
              </div>
            </>
          )}
        </div>
      </main>
    </div>
  );
}
