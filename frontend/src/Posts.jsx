import React, { useContext, useEffect, useState } from 'react';
import { AuthContext } from './App';

function PermissionButton({ can, onClick, children, ...props }) {
  return <button disabled={!can} onClick={can ? onClick : undefined} title={!can ? 'You do not have permission' : ''} {...props}>{children}</button>;
}

function formatDate(dateString) {
  if (!dateString) return 'Unknown date';
  const date = new Date(dateString);
  const options = { year: 'numeric', month: 'short', day: 'numeric' };
  return date.toLocaleDateString('en-US', options);
}

function formatTime(dateString) {
  if (!dateString) return 'Unknown time';
  const date = new Date(dateString);
  const options = { hour: '2-digit', minute: '2-digit' };
  return date.toLocaleTimeString('en-US', options);
}

export default function Posts() {
  const { accessToken, user, refresh, setAccessToken } = useContext(AuthContext);
  const [posts, setPosts] = useState([]);
  const [newTitle, setNewTitle] = useState('');
  const [newContent, setNewContent] = useState('');
  const [editId, setEditId] = useState(null);
  const [editTitle, setEditTitle] = useState('');
  const [editContent, setEditContent] = useState('');
  const [showEdit, setShowEdit] = useState(false);
  const [error, setError] = useState(null);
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

  useEffect(() => { fetchPosts(); }, []);

  async function fetchPosts() {
    let token = accessToken;
    let res = await fetch('http://localhost:5000/api/posts', { headers: token ? { Authorization: `Bearer ${token}` } : {} });
    if (res.status === 401) {
      token = await refresh();
      if (!token) return;
      res = await fetch('http://localhost:5000/api/posts', { headers: { Authorization: `Bearer ${token}` } });
    }
    const data = await res.json();
    setPosts(data);
  }

  // helper to call API with current access token and auto-refresh on 401
  async function authFetch(url, opts = {}) {
    let token = accessToken;
    const merged = { ...opts, headers: { ...(opts.headers || {}) } };
    if (token) merged.headers.Authorization = `Bearer ${token}`;

    let res = await fetch(url, merged);
    if (res.status === 401) {
      // try refresh once
      const newToken = await refresh();
      if (!newToken) return res;
      token = newToken;
      merged.headers.Authorization = `Bearer ${token}`;
      res = await fetch(url, merged);
    }
    return res;
  }

  async function create() {
    setError(null);
    const res = await authFetch('http://localhost:5000/api/posts', {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({ title: newTitle, content: newContent })
    });
    if (res && res.ok) { setNewTitle(''); setNewContent(''); fetchPosts(); }
    else {
      const txt = res ? await res.text() : 'Create failed';
      setError(txt || 'Create failed');
    }
  }

  function startEdit(post) {
    setEditId(post._id);
    setEditTitle(post.title);
    setEditContent(post.content);
    setShowEdit(true);
    setError(null);
  }

  async function update(e) {
    e.preventDefault();
    setError(null);
    const res = await authFetch(`http://localhost:5000/api/posts/${editId}`, {
      method: 'PUT',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({ title: editTitle, content: editContent })
    });
    if (res && res.ok) { setShowEdit(false); setEditId(null); fetchPosts(); }
    else {
      const txt = res ? await res.text() : 'Update failed';
      setError(txt || 'Update failed');
    }
  }

  async function remove(id) {
    if (!window.confirm('Are you sure you want to delete this post?')) return;
    setError(null);
    const res = await authFetch(`http://localhost:5000/api/posts/${id}`, { method: 'DELETE' });
    if (res && res.ok) fetchPosts(); else {
      const txt = res ? await res.text() : 'Delete failed';
      setError(txt || 'Delete failed');
    }
  }

  async function logout() {
    setAccessToken(null);
    await fetch('http://localhost:5000/api/auth/logout', { method: 'POST', credentials: 'include' });
  }

  // Permissions: Admin can edit/delete any, owner can edit/delete own
  function canEdit(post) {
    return user?.role === 'Admin' || user?.id === post.authorId?._id;
  }
  function canDelete(post) {
    // Only Admins may delete posts. Ownership-deletes by Editors removed for safety.
    return user?.role === 'Admin';
  }
  const canCreate = user?.role === 'Admin' || user?.role === 'Editor';

  return (
    <div className="posts-container">
      {/* Theme Toggle */}
      <button className="theme-toggle" onClick={toggleTheme} aria-label="Toggle theme">
        {theme === 'light' ? '🌙' : '☀️'}
      </button>

      <div className="header">
        <div>
          <h2 className="animated-title">Posts Dashboard</h2>
          <div className="user-badge">
            <span>👤 {user?.id}</span>
            <span className="user-role">{user?.role}</span>
          </div>
        </div>
        <button onClick={logout} className="animated-btn">Logout</button>
      </div>

      <div className="new-post">
        <input placeholder="Post Title" value={newTitle} onChange={e => setNewTitle(e.target.value)} className="animated-input" />
        <input placeholder="Post Content" value={newContent} onChange={e => setNewContent(e.target.value)} className="animated-input" />
        <PermissionButton can={canCreate} onClick={create} className="animated-btn">Create Post</PermissionButton>
      </div>

      {error && <div className="error animated-error" style={{marginBottom: '1.5rem'}}>{error}</div>}

      {posts.length === 0 ? (
        <div className="empty-state">
          <div className="empty-state-icon">📝</div>
          <div className="empty-state-text">No posts yet. Create your first post!</div>
        </div>
      ) : (
        <ul className="posts-list">
          {posts.map(post => (
            <li key={post._id} className="post-card animated-card">
              <h3>{post.title}</h3>
              <div className="post-meta-container">
                <div className="meta meta-author">
                  {post.authorId?.username || 'unknown'}
                </div>
                {post.createdAt && (
                  <>
                    <div className="meta meta-date">
                      {formatDate(post.createdAt)}
                    </div>
                    <div className="meta meta-time">
                      {formatTime(post.createdAt)}
                    </div>
                  </>
                )}
              </div>
              <p>{post.content}</p>
              <div className="actions">
                <PermissionButton can={canEdit(post)} onClick={() => startEdit(post)} className="animated-btn">Edit</PermissionButton>
                <PermissionButton can={canDelete(post)} onClick={() => remove(post._id)} className="animated-btn">Delete</PermissionButton>
              </div>
            </li>
          ))}
        </ul>
      )}

      {showEdit && (
        <div className="edit-modal" style={{position:'fixed',top:0,left:0,width:'100vw',height:'100vh',background:'var(--overlay)',display:'flex',alignItems:'center',justifyContent:'center',zIndex:1000,backdropFilter:'blur(4px)'}}>
          <form onSubmit={update} className="login-form" style={{maxWidth:450,animation:'fadeIn 0.3s ease-out'}}>
            <h2 className="animated-title">Edit Post</h2>
            <input
              type="text"
              value={editTitle}
              onChange={e => setEditTitle(e.target.value)}
              required
              className="animated-input"
              placeholder="Post Title"
            />
            <textarea
              value={editContent}
              onChange={e => setEditContent(e.target.value)}
              required
              className="animated-input"
              placeholder="Post Content"
              style={{minHeight:120,resize:'vertical',fontFamily:'inherit',lineHeight:'1.6'}}
            />
            <div style={{display:'flex',gap:12,marginTop:8}}>
              <button type="submit" className="animated-btn" style={{flex:1}}>Update</button>
              <button type="button" className="animated-btn" onClick={()=>setShowEdit(false)} style={{flex:1,background:'linear-gradient(135deg, #64748b, #475569)'}}>Cancel</button>
            </div>
            {error && <div className="error animated-error">{error}</div>}
          </form>
        </div>
      )}
    </div>
  );
}