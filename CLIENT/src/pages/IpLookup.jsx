import React, { useState } from 'react';
import Sidebar from '../component/sidebar';
import Navbar from '../component/navbar';
import { useAuth } from '../context/authcontext';
import { ipLookupApi } from '../services/securityservices';

const FIELDS = [
  { key: 'ip', label: 'IP Address' },
  { key: 'hostname', label: 'Hostname' },
  { key: 'country', label: 'Country' },
  { key: 'region', label: 'Region' },
  { key: 'city', label: 'City' },
  { key: 'timezone', label: 'Timezone' },
  { key: 'loc', label: 'Coordinates' },
  { key: 'org', label: 'Organization / ISP' },
  { key: 'postal', label: 'Metro Code' },
  { key: 'range', label: 'IP Range' },
];

export default function IpLookup() {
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
      const data = await ipLookupApi(user.token, input.trim());
      setResult(data);
    } catch (e) {
      setError(e.message);
    } finally {
      setLoading(false);
    }
  };

  const fields = FIELDS.filter(({ key }) => result && result[key] !== null && result[key] !== undefined);

  return (
    <div className="layout">
      <Sidebar />
      <main className="main-content">
        <Navbar title="IP Lookup" />
        <div className="page-body">
          <div className="tool-card">
            <div className="tool-title">IP Address Lookup</div>
            <div className="tool-sub">Enter any public IP address to get geolocation, ISP, and network information.</div>
            <div className="tool-row">
              <input
                className="form-input"
                value={input}
                onChange={(e) => { setInput(e.target.value); setResult(null); setError(''); }}
                placeholder="e.g. 8.8.8.8"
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
              <div className="section-head" style={{ marginBottom: '14px' }}>
                Results for {result.ip || input}
                {!result.success && result.hostname && (
                  <span style={{ fontSize: '12px', color: 'var(--text2)', marginLeft: '8px' }}>
                    (Hostname: {result.hostname})
                  </span>
                )}
              </div>

              {fields.length === 0 ? (
                <div className="alert alert-warn" style={{ marginTop: 0 }}>
                  ⚠️ No geolocation data found. This may be a private, reserved, or local IP address.
                </div>
              ) : (
                <div className="result-grid">
                  {fields.map(({ key, label }) => (
                    <div key={key} className="result-item">
                      <div className="result-key">{label}</div>
                      <div className="result-val">{String(result[key])}</div>
                    </div>
                  ))}
                </div>
              )}
            </div>
          )}
        </div>
      </main>
    </div>
  );
}
