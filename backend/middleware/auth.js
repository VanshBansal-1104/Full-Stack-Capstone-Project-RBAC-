const jwt = require('jsonwebtoken')
const { v4: uuidv4 } = require('uuid')

function authenticateJWT(req, res, next) {
  const authHeader = req.headers.authorization || ''
  const token = authHeader.startsWith('Bearer ') ? authHeader.slice(7) : null
  if (!token) return res.status(401).json({ message: 'Missing token' })

  try {
    const payload = jwt.verify(token, process.env.JWT_SECRET || 'replace_with_a_strong_secret')
    // attach user info
    req.user = { id: payload.sub, role: payload.role, jti: payload.jti }
    // correlation id for logging
    req.corrId = uuidv4()
    next()
  } catch (err) {
    return res.status(401).json({ message: 'Invalid or expired token' })
  }
}

module.exports = { authenticateJWT }
