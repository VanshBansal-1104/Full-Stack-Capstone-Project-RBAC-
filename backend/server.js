require('dotenv').config()
const express = require('express')
const mongoose = require('mongoose')
const cors = require('cors')
const helmet = require('helmet')
const morgan = require('morgan')
const rateLimit = require('express-rate-limit')
const cookieParser = require('cookie-parser')
const authRoutes = require('./routes/auth')
const postRoutes = require('./routes/posts')
const adminRoutes = require('./routes/admin')

const app = express()
const PORT = process.env.PORT || 5000

// Middlewares
app.use(helmet())
app.use(cors({ origin: true, credentials: true }))
app.use(express.json())
app.use(cookieParser())
app.use(morgan('tiny'))

// simple rate limiter
app.use(rateLimit({ windowMs: 60_000, max: 300 }))

// Routes
app.use('/api/auth', authRoutes)
app.use('/api/posts', postRoutes)
app.use('/api/admin', adminRoutes)

// health
app.get('/api/health', (req, res) => res.json({ ok: true }))

// Connect to MongoDB and start
mongoose
  .connect(process.env.MONGO_URI || 'mongodb://localhost:27017/rbac_demo')
  .then(() => {
    console.log('Connected to MongoDB')
    app.listen(PORT, () => console.log(`Server listening on ${PORT}`))
  })
  .catch((err) => {
    console.error('MongoDB connection error', err)
    process.exit(1)
  })
