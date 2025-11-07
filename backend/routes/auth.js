const express = require('express')
const bcrypt = require('bcrypt')
const jwt = require('jsonwebtoken')
const User = require('../models/User')
const router = express.Router()

const ACCESS_EXPIRES = process.env.ACCESS_TOKEN_EXPIRES || '15m'
const REFRESH_EXPIRES = process.env.REFRESH_TOKEN_EXPIRES || '7d'
const JWT_SECRET = process.env.JWT_SECRET || 'replace_with_a_strong_secret'

// login - issues access token (short-lived) with role claim
router.post('/login', async (req, res) => {
  const { username, password } = req.body || {}
  if (!username || !password) return res.status(400).json({ message: 'username and password required' })

  const user = await User.findOne({ username })
  if (!user) return res.status(401).json({ message: 'Invalid credentials' })

  const ok = await bcrypt.compare(password, user.passwordHash)
  if (!ok) return res.status(401).json({ message: 'Invalid credentials' })

  // create JWT
  const payload = { role: user.role }
  const token = jwt.sign(payload, JWT_SECRET, { subject: String(user._id), expiresIn: ACCESS_EXPIRES, jwtid: Date.now().toString() })
  const refresh = jwt.sign({ sub: String(user._id) }, JWT_SECRET, { expiresIn: REFRESH_EXPIRES })

  // Set refresh token as httpOnly cookie (demo). In production set secure:true and proper sameSite.
  res.cookie('refreshToken', refresh, {
    httpOnly: true,
    secure: process.env.NODE_ENV === 'production',
    sameSite: 'lax',
    maxAge: 1000 * 60 * 60 * 24 * 7 // 7 days
  })

  // Return only access token and user info to client-side (refresh stored in cookie)
  res.json({ accessToken: token, user: { id: user._id, username: user.username, role: user.role } })
})

// refresh endpoint (very simple)
router.post('/refresh', async (req, res) => {
  // prefer cookie-based refresh token
  const refreshToken = req.cookies?.refreshToken || req.body?.refreshToken
  if (!refreshToken) return res.status(400).json({ message: 'refreshToken required' })
  try {
    const payload = jwt.verify(refreshToken, JWT_SECRET)
    const userId = payload.sub || payload.sub
    const user = await User.findById(userId)
    if (!user) return res.status(401).json({ message: 'Invalid refresh token' })
    const token = jwt.sign({ role: user.role }, JWT_SECRET, { subject: String(user._id), expiresIn: ACCESS_EXPIRES, jwtid: Date.now().toString() })
    return res.json({ accessToken: token })
  } catch (err) {
    return res.status(401).json({ message: 'Invalid or expired refresh token' })
  }
})

// logout - clear refresh cookie
router.post('/logout', (req, res) => {
  res.clearCookie('refreshToken', { httpOnly: true, sameSite: 'lax' })
  return res.json({ ok: true })
})

module.exports = router
