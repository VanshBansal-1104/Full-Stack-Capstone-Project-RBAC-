const roles = require('../config/roles')

// returns middleware checking permission string like 'posts:update'
function authorize(permission) {
  return (req, res, next) => {
    const role = req.user?.role
    if (!role) return res.status(401).json({ message: 'Unauthenticated' })

    const rolePerms = roles[role] || {}
    if (rolePerms[permission]) return next()

    return res.status(403).json({ message: `Forbidden: missing permission ${permission}` })
  }
}

module.exports = { authorize }
