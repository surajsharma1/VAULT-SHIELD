import React, { useState } from 'react';
import Sidebar from '../component/sidebar';
import Navbar from '../component/navbar';
import { useAuth } from '../context/authcontext';
import { portScanApi } from '../services/securityservices';

const COMMON_SERVICES = {
  21: 'FTP', 22: 'SSH', 23: 'Telnet', 25: 'SMTP', 53: 'DNS',
  80: 'HTTP', 110: 'POP3', 143: 'IMAP', 443: 'HTTPS', 465: 'SMTPS',
  587: 'SMTP', 993: 'IMAPS', 995: 'POP3S', 3306: 'MySQL',
  3389: 'RDP', 5432: 'PostgreSQL', 6379: 'Redis', 8080: 'HTTP-Alt',
  8443: 'HTTPS-Alt', 27017: 'MongoDB',
};

export default function PortScanner() {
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
      const data = await portScanApi(user.token, input.trim());
      setResult(data);
    } catch (e) {
      setError(e.message);
    } finally {
      setLoading(false);
    }
  };

  // normalise: server may return { ports: [...] } or { open: [...], closed: [...] } or a flat array
  const normalisePorts = (data) => {
    if (!data) return [];
    if (Array.isArray(data)) return data;
    if (Array.isArray(data.ports)) return data.ports;
    const list = [];
    if (Array.isArray(data.open)) data.open.forEach((p) => list.push({ port: p, status: 'open', service: COMMON_SERVICES[p] || '' }));
    if (Array.isArray(data.closed)) data.closed.forEach((p) => list.push({ port: p, status: 'closed', service: COMMON_SERVICES[p] || '' }));
    return list;
  };

  const ports = normalisePorts(result);
  const openPorts = ports.filter((p) => p.status === 'open' || p.open === true);
  const closedPorts = ports.filter((p) => p.status !== 'open' && p.open !== true);

  return (
    <div className="layout">
      <Sidebar />
      <main className="main-content">
        <Navbar title="Port Scanner" />
        <div className="page-body">
          <div className="tool-card">
            <div className="tool-title">Port Scanner</div>
            <div className="tool-sub">
              Scan common ports on a host to identify open services. Enter a hostname or IP address.
            </div>
            <div className="alert alert-warn" style={{ marginBottom: '16px' }}>
              ⚠️ Only scan hosts you own or have explicit permission to test. Unauthorised port scanning may be illegal.
            </div>
            <div className="tool-row">
              <input
                className="form-input"
                value={input}
                onChange={(e) => { setInput(e.target.value); setResult(null); setError(''); }}
                placeholder="e.g. example.com or 192.168.1.1"
                onKeyDown={(e) => e.key === 'Enter' && handleSubmit()}
              />
              <button className="btn btn-primary" onClick={handleSubmit} disabled={loading || !input.trim()}>
                {loading ? 'Scanning...' : 'Scan'}
              </button>
            </div>
          </div>

          {error && <div className="alert alert-error">{error}</div>}

          {result && ports.length > 0 && (
            <div className="result-card">
              <div style={{ display: 'flex', alignItems: 'center', justifyContent: 'space-between', marginBottom: '16px' }}>
                <div className="section-head" style={{ margin: 0 }}>Scan Results — {input}</div>
                <div style={{ display: 'flex', gap: '8px' }}>
                  <span className="badge badge-green">{openPorts.length} open</span>
                  <span className="badge badge-gray">{closedPorts.length} closed</span>
                </div>
              </div>

              {openPorts.length > 0 && (
                <>
                  <div className="section-head" style={{ marginBottom: '10px' }}>Open Ports</div>
                  <div className="port-grid" style={{ marginBottom: '20px' }}>
                    {openPorts.map((p, i) => (
                      <div key={i} className="port-chip open">
                        <div className="port-num">{p.port}</div>
                        <div className="port-service">{p.service || COMMON_SERVICES[p.port] || 'Unknown'}</div>
                        <div className="port-status">Open</div>
                      </div>
                    ))}
                  </div>
                </>
              )}

              {closedPorts.length > 0 && (
                <>
                  <div className="section-head" style={{ marginBottom: '10px' }}>Closed / Filtered</div>
                  <div className="port-grid">
                    {closedPorts.map((p, i) => (
                      <div key={i} className="port-chip closed">
                        <div className="port-num">{p.port}</div>
                        <div className="port-service">{p.service || COMMON_SERVICES[p.port] || 'Unknown'}</div>
                        <div className="port-status">Closed</div>
                      </div>
                    ))}
                  </div>
                </>
              )}
            </div>
          )}

          {result && ports.length === 0 && (
            <div className="alert alert-warn">No port data returned from the server.</div>
          )}
        </div>
      </main>
    </div>
  );
}
