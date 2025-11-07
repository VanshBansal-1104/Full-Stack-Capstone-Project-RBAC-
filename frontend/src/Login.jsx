import React, { useState, useContext } from 'react';
import { AuthContext } from './App';

export default function Login() {
  const [username, setUsername] = useState('');
  const [password, setPassword] = useState('');
  const [error, setError] = useState(null);
  // single selection: 'visitor' | 'staff' | null
  const [selection, setSelection] = useState(null);
  const [visitorUser, setVisitorUser] = useState('viewer');
  const [visitorPass, setVisitorPass] = useState('viewerpass');
  const { setAccessToken } = useContext(AuthContext);

  async function doLogin(creds) {
    setError(null);
    try {
      const res = await fetch('http://localhost:5000/api/auth/login', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        credentials: 'include', // get refresh cookie
        body: JSON.stringify(creds)
      });
      if (!res.ok) {
        const txt = await res.text().catch(()=>null)
        throw new Error(txt || 'Login failed')
      }
      const data = await res.json();
      setAccessToken(data.accessToken);
    } catch (e) {
      setError(typeof e === 'string' ? e : (e.message || 'Login failed'));
    }
  }

  // visitor quick-login was removed per request; visitor credentials are available via Visitor Sign In form

  async function handleVisitorSubmit(e) {
    e.preventDefault();
    await doLogin({ username: visitorUser, password: visitorPass });
  }

  async function handleStaffSubmit(e) {
    e.preventDefault();
    await doLogin({ username, password });
  }

  return (
    <div className="login-container">
      <div className="login-form" style={{maxWidth:420}}>
        <h2 className="animated-title">Welcome</h2>
        <p className="login-description" style={{color:'#94a3b8',lineHeight:1.4,marginTop:8, textAlign:'center'}}>
          Welcome to the RBAC demo application — a secure content-management sandbox showcasing role-based access controls.
        </p>

        <div style={{display:'flex',flexDirection:'column',gap:12}}>
          <div style={{display:'flex',gap:8,justifyContent:'center'}} role="tablist" aria-label="Login type">
            <button
              type="button"
              className={`animated-btn ${selection === 'visitor' ? 'selected' : ''}`}
              onClick={() => setSelection(selection === 'visitor' ? null : 'visitor')}
              aria-pressed={selection === 'visitor'}
            >
              Visitor Sign In
            </button>
            <button
              type="button"
              className={`animated-btn ${selection === 'staff' ? 'selected' : ''}`}
              onClick={() => setSelection(selection === 'staff' ? null : 'staff')}
              aria-pressed={selection === 'staff'}
            >
              Staff Sign In
            </button>
          </div>
        </div>

        {selection === 'visitor' && (
          <form onSubmit={handleVisitorSubmit} style={{display:'flex',flexDirection:'column',gap:12,marginTop:10}}>
            <input
              type="text"
              placeholder="Visitor Username"
              value={visitorUser}
              onChange={e => setVisitorUser(e.target.value)}
              required
              className="animated-input"
            />
            <input
              type="password"
              placeholder="Visitor Password"
              value={visitorPass}
              onChange={e => setVisitorPass(e.target.value)}
              required
              className="animated-input"
            />
            <div style={{display:'flex',gap:12}}>
              <button type="submit" className="animated-btn">Visitor Login</button>
            </div>
          </form>
        )}

        {selection === 'staff' && (
          <form onSubmit={handleStaffSubmit} style={{display:'flex',flexDirection:'column',gap:12,marginTop:10}}>
            <input
              type="text"
              placeholder="Username"
              value={username}
              onChange={e => setUsername(e.target.value)}
              required
              className="animated-input"
            />
            <input
              type="password"
              placeholder="Password"
              value={password}
              onChange={e => setPassword(e.target.value)}
              required
              className="animated-input"
            />
            <button type="submit" className="animated-btn">Staff Login</button>
            <div style={{fontSize:13,color:'#6b7280'}}>Use admin/editor credentials here</div>
          </form>
        )}

  {error && <div className="error animated-error">{error}</div>}
      </div>
    </div>
  );
}
