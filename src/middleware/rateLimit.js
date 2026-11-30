// Lightweight in-memory rate limiter (no external Redis needed for free tier)
function createRateLimiter({ windowMs = 60_000, max = 60, message = 'Too many requests. Please slow down.' } = {}) {
  const hits = new Map();

  return function rateLimitMiddleware(req, res, next) {
    const now = Date.now();
    const ip = (req.headers['x-forwarded-for'] || req.socket.remoteAddress || 'unknown')
      .toString()
      .split(',')[0]
      .trim();

    const record = hits.get(ip);
    if (!record || now > record.resetAt) {
      hits.set(ip, { count: 1, resetAt: now + windowMs });
    } else {
      record.count += 1;
      if (record.count > max) {
        return res.status(429).json({ error: message });
      }
    }

    // Periodic lightweight cleanup to keep memory tiny
    if (hits.size > 1000) {
      for (const [k, v] of hits.entries()) {
        if (now > v.resetAt) hits.delete(k);
      }
    }

    return next();
  };
}

module.exports = { createRateLimiter };
