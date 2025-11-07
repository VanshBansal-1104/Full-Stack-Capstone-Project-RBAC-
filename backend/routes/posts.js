const express = require('express')
const Post = require('../models/Post')
const Audit = require('../models/Audit')
const { authenticateJWT } = require('../middleware/auth')
const { authorize } = require('../middleware/authorize')
const router = express.Router()

// Create post
router.post('/', authenticateJWT, authorize('posts:create'), async (req, res) => {
  const { title, content } = req.body || {}
  if (!title || !content) return res.status(400).json({ message: 'title and content required' })
  const post = new Post({ title, content, authorId: req.user.id })
  await post.save()
  try { await Audit.create({ action: 'create', resource: 'Post', resourceId: post._id, performedBy: req.user.id, meta: { title } }) } catch(e) { console.warn('audit failed', e) }
  res.status(201).json(post)
})

// Read posts (scoped by role: Viewer/Editor see posts; Editors see all reads but mutations restricted later)
router.get('/', authenticateJWT, authorize('posts:read'), async (req, res) => {
  const role = req.user.role
  let query = {}
  // For Editors we show all posts for read as well. If you want restricted view, change here.
  // Example: show only own posts for some roles
  const posts = await Post.find(query).populate('authorId', 'username role')
  res.json(posts)
})

// Update post
router.put('/:id', authenticateJWT, authorize('posts:update'), async (req, res) => {
  const { id } = req.params
  const { title, content } = req.body || {}
  const post = await Post.findById(id)
  if (!post) return res.status(404).json({ message: 'Not found' })

  // Ownership check: Editors can only edit their own posts
  if (req.user.role === 'Editor' && String(post.authorId) !== String(req.user.id)) {
    return res.status(403).json({ message: 'Editors can only update their own posts' })
  }

  post.title = title || post.title
  post.content = content || post.content
  post.updatedAt = new Date()
  await post.save()
  try { await Audit.create({ action: 'update', resource: 'Post', resourceId: post._id, performedBy: req.user.id, meta: { title: post.title } }) } catch(e){ console.warn('audit failed', e) }
  res.json(post)
})

// Delete post
router.delete('/:id', authenticateJWT, authorize('posts:delete'), async (req, res) => {
  const { id } = req.params
  const post = await Post.findById(id)
  if (!post) return res.status(404).json({ message: 'Not found' })

  // Ownership: Editors don't have delete permission in roles config, but if change, enforce here
  if (req.user.role === 'Editor' && String(post.authorId) !== String(req.user.id)) {
    return res.status(403).json({ message: 'Editors can only delete their own posts' })
  }

  // prefer model-level delete to avoid issues with document helpers in newer mongoose versions
  try {
    await Post.findByIdAndDelete(id)
    try { await Audit.create({ action: 'delete', resource: 'Post', resourceId: post._id, performedBy: req.user.id }) } catch(e){ console.warn('audit failed', e) }
    return res.json({ ok: true })
  } catch (err) {
    console.error('Delete post error', err)
    return res.status(500).json({ message: 'Delete failed' })
  }
})

module.exports = router
