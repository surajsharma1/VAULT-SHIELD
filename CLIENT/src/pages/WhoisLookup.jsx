import React, { useState } from 'react';
import Sidebar from '../component/sidebar';
import Navbar from '../component/navbar';
import { useAuth } from '../context/authcontext';
import { whoisLookupApi } from '../services/securityservices';

// whois-json returns camelCase keys - map them to display labels
const FIELD_MAP = [
  { keys: ['domainName', 'domain'], label: 'Domain Name' },
  { keys: ['registrar'], label: 'Registrar' },
  { keys: ['registrantName', 'registrant'], label: 'Registrant Name' },
  { keys: ['registrantOrganization', 'registrantOrg', 'org'], label: 'Registrant Org' },
  { keys: ['registrantCountry', 'country'], label: 'Registrant Country' },
  { keys: ['creationDate', 'createdDate', 'created'], label: 'Created Date' },
  { keys: ['updatedDate', 'updatedDate', 'updated'], label: 'Updated Date' },
  { keys: ['registryExpiryDate', 'expiryDate', 'expires'], label: 'Expiry Date' },
  { keys: ['domainStatus', 'status'], label: 'Status' },
  { keys: ['nameServer', 'nameServers'], label: 'Name Servers' },
];

const findValue = (obj, keys) => {
  for (const k of keys) {
    if (obj[k] !== undefined && obj[k] !== null && obj[k] !== '') return obj[k];
  }
  return null;
};

const formatValue = (val) => {
  if (Array.isArray(val)) return val.join(', ');
  if (typeof val === 'object') return JSON.stringify(val);
  return String(val);
};

export default function WhoisLookup() {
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
      // Accept full URLs or bare domains — extract hostname if needed
      let domain = input.trim();
      try {
        if (/^https?:\/\//i.test(domain)) {
          domain = new URL(domain).hostname;
        } else if (domain.includes('/')) {
          domain = domain.split('/')[0];
        }
      } catch { /* send as-is, server will validate */ }
      domain = domain.split(':')[0];

      const data = await whoisLookupApi(user.token, domain);
      // Backend returns { success, data: {...} }
      setResult(data.data || data);
    } catch (e) {
      setError(e.message);
    } finally {
      setLoading(false);
    }
  };

  const fields = FIELD_MAP
    .map(({ keys, label }) => ({ label, value: findValue(result || {}, keys) }))
    .filter(({ value }) => value !== null);

  // Any keys not in our field map — show as raw
  const knownKeys = FIELD_MAP.flatMap((f) => f.keys);
  const extraEntries = result
    ? Object.entries(result).filter(([k]) => !knownKeys.includes(k) && typeof result[k] !== 'object')
    : [];

  return (
    <div className="layout">
      <Sidebar />
      <main className="main-content">
        <Navbar title="WHOIS Lookup" />
        <div className="page-body">
          <div className="tool-card">
            <div className="tool-title">WHOIS Domain Lookup</div>
            <div className="tool-sub">Find registration details, ownership, and expiry information for any domain.</div>
            <div className="tool-row">
              <input
                className="form-input"
                value={input}
                onChange={(e) => { setInput(e.target.value); setResult(null); setError(''); }}
                placeholder="e.g. google.com or https://google.com"
                onKeyDown={(e) => e.key === 'Enter' && handleSubmit()}
              />
              <button className="btn btn-primary" onClick={handleSubmit} disabled={loading || !input.trim()}>
                {loading ? 'Looking up...' : 'Lookup'}
              </button>
            </div>
          </div>

          {error && <div className="alert alert-error">{error}</div>}

          {result && (
            <div className="result-card">
              <div className="section-head" style={{ marginBottom: '14px' }}>WHOIS data for {input}</div>
              {fields.length === 0 ? (
                <p style={{ color: 'var(--text2)', fontSize: '13px' }}>
                  WHOIS data retrieved but no standard fields found. See raw output below.
                </p>
              ) : (
                <div className="result-grid" style={{ marginBottom: extraEntries.length ? '16px' : '0' }}>
                  {fields.map(({ label, value }) => (
                    <div key={label} className="result-item">
                      <div className="result-key">{label}</div>
                      <div className="result-val" style={{ fontSize: '12px', wordBreak: 'break-word' }}>
                        {formatValue(value)}
                      </div>
                    </div>
                  ))}
                </div>
              )}

              {extraEntries.length > 0 && (
                <details style={{ marginTop: '12px' }}>
                  <summary style={{ fontSize: '12px', color: 'var(--text2)', cursor: 'pointer', marginBottom: '8px' }}>
                    Show all raw fields ({extraEntries.length})
                  </summary>
                  <div style={{
                    background: 'var(--surface2)', borderRadius: 'var(--radius)', padding: '12px',
                    fontSize: '11px', fontFamily: 'var(--mono)', color: 'var(--text2)',
                    maxHeight: '300px', overflowY: 'auto',
                  }}>
                    {extraEntries.map(([k, v]) => (
                      <div key={k} style={{ display: 'flex', gap: '8px', marginBottom: '4px' }}>
                        <span style={{ color: 'var(--green)', minWidth: '150px', flexShrink: 0 }}>{k}:</span>
                        <span style={{ wordBreak: 'break-all' }}>{formatValue(v)}</span>
                      </div>
                    ))}
                  </div>
                </details>
              )}
            </div>
          )}
        </div>
      </main>
    </div>
  );
}
