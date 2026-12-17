const express = require('express');
const { register, login, getMe } = require('../controllers/authController');
const { protect } = require('../middleware/authMiddleware');

const router = express.Router();

/**
 * Lightweight in-memory rate limiter for authentication routes.
 * Note: An in-memory store is suitable for single-instance academic/local deployments,
 * not distributed multi-instance production environments (use Redis/shared store there).
 */
const createAuthRateLimiter = ({ windowMs, maxAttempts, message }) => {
  const hits = new Map();

  return (req, res, next) => {
    const now = Date.now();
    const key = req.ip || req.socket?.remoteAddress || 'unknown';
    const entry = hits.get(key);

    if (!entry || entry.resetAt <= now) {
      hits.set(key, { count: 1, resetAt: now + windowMs });
      return next();
    }

    if (entry.count >= maxAttempts) {
      const retryAfterSeconds = Math.max(1, Math.ceil((entry.resetAt - now) / 1000));
      res.setHeader('Retry-After', String(retryAfterSeconds));
      return res.status(429).json({
        success: false,
        message,
      });
    }

    entry.count += 1;

    // Periodic cleanup of expired entries
    if (hits.size > 1000) {
      for (const [ip, record] of hits.entries()) {
        if (record.resetAt <= now) hits.delete(ip);
      }
    }

    return next();
  };
};

const loginRateLimiter = createAuthRateLimiter({
  windowMs: 15 * 60 * 1000, // 15 minutes
  maxAttempts: Number(process.env.AUTH_LOGIN_RATE_LIMIT || 15),
  message: 'Too many login attempts. Please try again in a few minutes.',
});

const registerRateLimiter = createAuthRateLimiter({
  windowMs: 15 * 60 * 1000, // 15 minutes
  maxAttempts: Number(process.env.AUTH_REGISTER_RATE_LIMIT || 10),
  message: 'Too many registration attempts. Please try again later.',
});

router.post('/register', registerRateLimiter, register);
router.post('/login', loginRateLimiter, login);
router.get('/me', protect, getMe);

module.exports = router;
