import React, { useState } from 'react';
import Sidebar from '../component/sidebar';
import Navbar from '../component/navbar';
import { useAuth } from '../context/authcontext';
import { scanUrlApi } from '../services/securityservices';

const QUIZ = [
  {
    q: 'Which of these URLs is most likely a phishing attempt?',
    opts: ['https://paypal.com/login', 'https://paypal-secure-verify.xyz/login', 'https://www.paypal.com/myaccount', 'paypal.com'],
    answer: 1,
    explain: 'The second option uses a suspicious domain (paypal-secure-verify.xyz) not affiliated with PayPal.',
  },
  {
    q: 'What does HTTPS guarantee?',
    opts: ['The website is legitimate', 'The connection is encrypted', 'The website owner is verified', 'All of the above'],
    answer: 1,
    explain: 'HTTPS only encrypts the connection. Phishing sites can also have valid HTTPS certificates.',
  },
  {
    q: 'An email says "Your account will be deleted in 2 hours!" — what should you do?',
    opts: ['Click the link immediately', 'Call the support number in the email', 'Navigate to the official site manually', 'Forward to friends'],
    answer: 2,
    explain: 'Urgency is a classic phishing tactic. Always navigate to the official site directly rather than clicking email links.',
  },
  {
    q: 'Which is a common sign of a phishing email?',
    opts: ['Sent from support@company.com', 'Contains your full name and account number', 'Generic greeting like "Dear Customer"', 'Includes the company\'s physical address'],
    answer: 2,
    explain: 'Phishing emails often use generic greetings. Legitimate companies usually address you by name.',
  },
  {
    q: 'What is "spear phishing"?',
    opts: ['Mass phishing sent to thousands', 'Targeted attack using personal information about the victim', 'Phishing via phone calls', 'Phishing via SMS messages'],
    answer: 1,
    explain: 'Spear phishing is highly targeted — attackers research their victim and craft convincing, personalised messages.',
  },
];

const TIPS = [
  { title: 'Check the URL carefully', desc: 'Phishing sites mimic real ones with subtle changes — like "go0gle.com" or "paypal-secure.xyz". Always verify the exact domain before typing anything.' },
  { title: 'HTTPS doesn\'t mean safe', desc: 'A padlock icon means the connection is encrypted, not that the site is legitimate. Phishing sites can also have SSL certificates.' },
  { title: 'Don\'t click email links directly', desc: 'Navigate manually to websites instead of clicking links in emails, especially for banks, email providers, and social media.' },
  { title: 'Urgency is a red flag', desc: '"Your account will be closed in 24 hours!" — Phishers create fake urgency to stop you from thinking clearly. Slow down.' },
  { title: 'Enable 2FA everywhere', desc: 'Even if your password is stolen, two-factor authentication prevents attackers from accessing your account without a second factor.' },
];

function QuizSection() {
  const [idx, setIdx] = useState(0);
  const [answered, setAnswered] = useState(false);
  const [chosen, setChosen] = useState(null);
  const [score, setScore] = useState(0);

  const reset = () => { setIdx(0); setAnswered(false); setChosen(null); setScore(0); };
  const next = () => { setIdx(idx + 1); setAnswered(false); setChosen(null); };

  const answer = (i) => {
    if (answered) return;
    setChosen(i);
    setAnswered(true);
    if (i === QUIZ[idx].answer) setScore((s) => s + 1);
  };

  if (idx >= QUIZ.length) {
    return (
      <div className="quiz-wrap">
        <div className="quiz-done">
          <div className="quiz-score">{score}/{QUIZ.length}</div>
          <h3>{score === QUIZ.length ? 'Perfect score! 🎉' : score >= 3 ? 'Good job! 👍' : 'Keep learning 📚'}</h3>
          <p>You answered {score} out of {QUIZ.length} questions correctly.</p>
          <button className="btn btn-primary" onClick={reset}>Retry Quiz</button>
        </div>
      </div>
    );
  }

  const q = QUIZ[idx];
  return (
    <div className="quiz-wrap">
      <div className="quiz-prog">Question {idx + 1} of {QUIZ.length}</div>
      <div className="quiz-q">{q.q}</div>
      <div className="quiz-opts">
        {q.opts.map((opt, i) => {
          let cls = 'quiz-opt';
          if (answered) {
            if (i === q.answer) cls += ' correct';
            else if (i === chosen) cls += ' wrong';
            else cls += ' dim';
          }
          return (
            <button key={i} className={cls} disabled={answered} onClick={() => answer(i)}>
              {opt}
            </button>
          );
        })}
      </div>
      {answered && (
        <div className={`quiz-explain ${chosen === q.answer ? 'correct-bg' : 'wrong-bg'}`}>
          {q.explain}
          {idx < QUIZ.length - 1 ? (
            <div style={{ marginTop: '10px' }}>
              <button className="btn btn-primary" style={{ fontSize: '12px', padding: '6px 14px' }} onClick={next}>
                Next →
              </button>
            </div>
          ) : (
            <div style={{ marginTop: '10px' }}>
              <button className="btn btn-primary" style={{ fontSize: '12px', padding: '6px 14px' }} onClick={() => setIdx(QUIZ.length)}>
                See Results
              </button>
            </div>
          )}
        </div>
      )}
    </div>
  );
}

export default function PhishingChecker() {
  const { user } = useAuth();
  const [tab, setTab] = useState('scan');
  const [url, setUrl] = useState('');
  const [result, setResult] = useState(null);
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState('');

  const doScan = async () => {
    if (!url.trim()) return;
    setLoading(true);
    setResult(null);
    setError('');
    try {
      const data = await scanUrlApi(user.token, url.trim());
      setResult(data);
    } catch (e) {
      setError(e.message);
    } finally {
      setLoading(false);
    }
  };

  const riskColors = { HIGH: '#ff4d6a', MEDIUM: '#ffb020', LOW: '#facc15', SAFE: '#00d97e' };
  const level = result
    ? (result.level || (result.riskScore >= 70 ? 'HIGH' : result.riskScore >= 40 ? 'MEDIUM' : result.riskScore >= 10 ? 'LOW' : 'SAFE'))
    : null;

  return (
    <div className="layout">
      <Sidebar />
      <main className="main-content">
        <Navbar title="Phishing Awareness" />
        <div className="page-body">
          <div className="tabs">
            {['scan', 'tips', 'quiz'].map((t) => (
              <button
                key={t}
                className={`tab-btn${tab === t ? ' active' : ''}`}
                onClick={() => setTab(t)}
              >
                {t === 'scan' ? 'URL Scanner' : t === 'tips' ? 'Safety Tips' : 'Phishing Quiz'}
              </button>
            ))}
          </div>

          {tab === 'scan' && (
            <div className="scan-card">
              <div className="scan-title">Scan a URL for phishing signals</div>
              <div className="scan-sub">Paste any link below to check for known phishing indicators.</div>
              <div className="scan-row">
                <input
                  className="form-input"
                  value={url}
                  onChange={(e) => { setUrl(e.target.value); setResult(null); setError(''); }}
                  placeholder="https://example.com"
                  onKeyDown={(e) => e.key === 'Enter' && doScan()}
                />
                <button className="btn btn-primary" onClick={doScan} disabled={loading || !url.trim()}>
                  {loading ? 'Scanning...' : 'Scan'}
                </button>
              </div>

              {error && <div className="alert alert-error" style={{ marginTop: '16px' }}>{error}</div>}

              {result && level && (
                <div className="scan-result" style={{ border: `2px solid ${riskColors[level]}` }}>
                  <div className="result-header" style={{ background: riskColors[level], color: '#000' }}>
                    {level === 'SAFE' ? '✓ No phishing signals detected' : `${level} RISK — Suspicious indicators found`}
                  </div>
                  <div className="result-body">
                    <div className="result-url">{url}</div>
                    {result.findings && result.findings.length > 0 ? (
                      result.findings.map((f, i) => (
                        <div key={i} className="finding-item" style={{ flexDirection: 'column', alignItems: 'flex-start', gap: '4px' }}>
                          <div style={{ display: 'flex', alignItems: 'center', gap: '8px' }}>
                            <span className={`sev sev-${f.severity?.toLowerCase()}`}>
                              {f.severity?.toUpperCase()}
                            </span>
                            <span>{f.label || f.message}</span>
                          </div>
                          {f.detail && (
                            <div style={{ fontSize: '11px', color: 'var(--text2)', paddingLeft: '0', marginTop: '2px', lineHeight: '1.5' }}>
                              {f.detail}
                            </div>
                          )}
                        </div>
                      ))
                    ) : (
                      <p style={{ color: 'var(--green)', fontSize: '13px', fontWeight: 600 }}>
                        ✓ This URL appears safe to visit.
                      </p>
                    )}
                    {result.riskScore !== undefined && (
                      <p style={{ marginTop: '12px', fontSize: '12px', color: 'var(--text2)' }}>
                        Risk Score: <strong style={{ color: 'var(--text)' }}>{result.riskScore}/100</strong>
                      </p>
                    )}
                  </div>
                </div>
              )}
            </div>
          )}

          {tab === 'tips' && (
            <div className="tip-list">
              {TIPS.map((tip, i) => (
                <div key={i} className="tip-block">
                  <div className="tip-num">{i + 1}</div>
                  <div>
                    <div className="tip-block-title">{tip.title}</div>
                    <div className="tip-block-desc">{tip.desc}</div>
                  </div>
                </div>
              ))}
            </div>
          )}

          {tab === 'quiz' && <QuizSection />}
        </div>
      </main>
    </div>
  );
}
