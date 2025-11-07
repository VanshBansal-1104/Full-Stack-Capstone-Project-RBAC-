
const express = require('express')
const User = require('../models/User')
const bcrypt = require('bcrypt')
const { authenticateJWT } = require('../middleware/auth')
const { authorize } = require('../middleware/authorize')

const router = express.Router()

// Admin only: list users
router.get('/users', authenticateJWT, authorize('users:manage'), async (req, res) => {
  const users = await User.find({}, 'username role createdAt')
  res.json(users)
})

// Admin: create user (seed route or admin panel)
router.post('/users', authenticateJWT, authorize('users:manage'), async (req, res) => {
  const { username, password, role } = req.body || {}
  if (!username || !password) return res.status(400).json({ message: 'username and password required' })
  const existing = await User.findOne({ username })
  if (existing) return res.status(400).json({ message: 'username exists' })
  const hash = await bcrypt.hash(password, 10)
  const u = new User({ username, passwordHash: hash, role: role || 'Viewer' })
  await u.save()
  // audit user creation
  try { const Audit = require('../models/Audit'); await Audit.create({ action: 'create_user', resource: 'User', resourceId: u._id, performedBy: req.user.id, meta: { username, role: u.role } }) } catch(e){ console.warn('audit failed', e) }
  res.status(201).json({ id: u._id, username: u.username, role: u.role })
})

module.exports = router
