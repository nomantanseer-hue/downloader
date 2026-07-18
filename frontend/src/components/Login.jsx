import React, { useState } from 'react';
import { Lock, Eye, EyeOff, ShieldAlert } from 'lucide-react';

export default function Login({ onLogin }) {
  const [email, setEmail] = useState('');
  const [password, setPassword] = useState('');
  const [showPassword, setShowPassword] = useState(false);
  const [error, setError] = useState('');
  const [isLoading, setIsLoading] = useState(false);

  const handleSubmit = async (e) => {
    e.preventDefault();
    if (!password.trim()) return;

    setIsLoading(true);
    setError('');

    try {
      const apiBase = window.location.host.includes('5173') ? 'http://localhost:8000' : '';
      const payload = {
        email: email.trim() || undefined,
        password: password.trim()
      };
      
      const res = await fetch(`${apiBase}/api/login`, {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify(payload)
      });

      const data = await res.json();
      if (!res.ok) {
        throw new Error(data.detail || 'Access Denied: Invalid credentials.');
      }

      onLogin(data.token);
    } catch (err) {
      setError(err.message);
    } finally {
      setIsLoading(false);
    }
  };

  return (
    <div className="login-overlay">
      <div className="login-card glass-panel fade-in" style={{ padding: '2rem 2.5rem' }}>
        <div className="login-header">
          <div style={{ display: 'flex', justifyContent: 'center', gap: '0.75rem', alignItems: 'center', marginBottom: '0.75rem' }}>
            <svg className="flag-wave" width="40" height="26" viewBox="0 0 300 200" style={{ borderRadius: '4px', border: '1px solid rgba(255,255,255,0.15)', overflow: 'hidden' }}>
              <rect width="300" height="200" fill="#01411C" />
              <rect width="75" height="200" fill="#FFFFFF" />
              <circle cx="187.5" cy="100" r="50" fill="#FFFFFF" />
              <circle cx="199.5" cy="91" r="50" fill="#01411C" />
              <polygon points="187.5,79 190.5,88 200,88 192.5,93 195,101 187.5,96 180,101 182.5,93 175,88 184.5,88" fill="#FFFFFF" />
            </svg>
            <div className="login-logo-glow" style={{ margin: 0, width: '48px', height: '48px' }}>
              <Lock size={22} color="var(--accent-cyan)" />
            </div>
          </div>
          <h2>let's download.online</h2>
          <p style={{ fontSize: '0.8rem', color: 'var(--text-secondary)', marginTop: '4px' }}>
            Enter your buyer login credentials or master access password to unlock the portal.
          </p>
        </div>

        <form onSubmit={handleSubmit} className="login-form" style={{ display: 'flex', flexDirection: 'column', gap: '1rem' }}>
          
          {/* Email input field */}
          <div className="form-group" style={{ display: 'flex', flexDirection: 'column', gap: '4px', textAlign: 'left' }}>
            <label style={{ fontSize: '0.75rem', fontWeight: 600, color: 'var(--text-muted)' }}>Email (Optional for Master Mode)</label>
            <div className="input-wrapper" style={{ margin: 0 }}>
              <input
                type="email"
                placeholder="buyer@schoolsit.pk"
                className="url-input"
                value={email}
                onChange={(e) => setEmail(e.target.value)}
                disabled={isLoading}
                style={{ width: '100%' }}
              />
            </div>
          </div>

          {/* Password input field */}
          <div className="form-group" style={{ display: 'flex', flexDirection: 'column', gap: '4px', textAlign: 'left' }}>
            <label style={{ fontSize: '0.75rem', fontWeight: 600, color: 'var(--text-muted)' }}>Password</label>
            <div className={`input-wrapper ${error ? 'error-glow' : ''}`} style={{ margin: 0 }}>
              <input
                type={showPassword ? 'text' : 'password'}
                placeholder="••••••••"
                className="url-input"
                value={password}
                onChange={(e) => setPassword(e.target.value)}
                disabled={isLoading}
                style={{ width: '100%' }}
              />
              <button
                type="button"
                className="btn-icon"
                style={{ border: 'none', background: 'transparent', marginRight: '0.5rem' }}
                onClick={() => setShowPassword(!showPassword)}
                disabled={isLoading}
              >
                {showPassword ? <EyeOff size={16} /> : <Eye size={16} />}
              </button>
            </div>
          </div>

          {error && (
            <div className="login-error" style={{ margin: '0' }}>
              <ShieldAlert size={16} />
              <span>{error}</span>
            </div>
          )}

          <button
            type="submit"
            className="btn btn-primary"
            style={{ width: '100%', padding: '0.85rem', fontSize: '0.95rem', marginTop: '0.5rem' }}
            disabled={isLoading || !password.trim()}
          >
            {isLoading ? 'Verifying...' : 'Unlock Portal'}
          </button>
        </form>

        <div className="login-footer">
          <span>let's download.online Suite • Protected Local Server</span>
        </div>
      </div>
    </div>
  );
}
