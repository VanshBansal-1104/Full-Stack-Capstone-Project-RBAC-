import React, { useState, useEffect, createContext } from 'react'
import Login from './Login'
import Posts from './Posts'
import jwtDecode from 'jwt-decode'

export const AuthContext = createContext()

export default function App(){
  const [accessToken, setAccessToken] = useState(null)
  const [user, setUser] = useState(null)
  const [theme, setTheme] = useState(() => {
    return localStorage.getItem('theme') || 'light';
  });

  // Apply theme on mount and change
  useEffect(() => {
    document.documentElement.setAttribute('data-theme', theme);
    localStorage.setItem('theme', theme);
  }, [theme]);

  const toggleTheme = () => {
    setTheme(prevTheme => prevTheme === 'light' ? 'dark' : 'light');
  };

  // decode token to extract role/user
  useEffect(() => {
    if (accessToken) {
      try {
        const p = jwtDecode(accessToken)
        setUser({ id: p.sub, role: p.role })
      } catch(e){ setUser(null) }
    } else {
      setUser(null)
    }
  }, [accessToken])

  async function refresh() {
    try {
      const res = await fetch('http://localhost:5000/api/auth/refresh', { method: 'POST', credentials: 'include' })
      if (!res.ok) throw new Error('refresh failed')
      const data = await res.json()
      setAccessToken(data.accessToken)
      return data.accessToken
    } catch (e) {
      setAccessToken(null)
      return null
    }
  }

  return (
    <AuthContext.Provider value={{ accessToken, setAccessToken, user, refresh }}>
      {/* Theme Toggle for Login Page */}
      {!accessToken && (
        <button className="theme-toggle" onClick={toggleTheme} aria-label="Toggle theme">
          {theme === 'light' ? '🌙' : '☀️'}
        </button>
      )}
      
      <div className="app">
        <h1 style={{textAlign:'center',fontWeight:800,letterSpacing:'-0.5px',fontSize:'2.5rem',marginBottom:'3rem'}}>
          RBAC Project Demo
        </h1>
        {!accessToken ? <Login /> : <Posts />}
      </div>
    </AuthContext.Provider>
  )
}