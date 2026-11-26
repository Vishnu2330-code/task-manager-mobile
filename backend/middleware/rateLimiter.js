function createRateLimiter({
  windowMs = 15 * 60 * 1000,
  max = 100,
  message = "Too many requests, please try again later",
  keyPrefix = "global",
} = {}) {
  const hits = new Map();

  // Periodic cleanup to avoid unbounded memory growth
  const cleanup = setInterval(() => {
    const now = Date.now();
    for (const [key, entry] of hits.entries()) {
      if (now > entry.resetAt) {
        hits.delete(key);
      }
    }
  }, Math.min(windowMs, 60 * 1000));

  if (typeof cleanup.unref === "function") {
    cleanup.unref();
  }

  function middleware(req, res, next) {
    if (process.env.DISABLE_RATE_LIMIT === "true") {
      return next();
    }

    const ip =
      req.ip ||
      req.headers["x-forwarded-for"] ||
      req.socket?.remoteAddress ||
      "unknown";
    const key = `${keyPrefix}:${ip}`;
    const now = Date.now();

    let entry = hits.get(key);
    if (!entry || now > entry.resetAt) {
      entry = { count: 0, resetAt: now + windowMs };
    }

    entry.count += 1;
    hits.set(key, entry);

    const remaining = Math.max(0, max - entry.count);
    res.setHeader("X-RateLimit-Limit", String(max));
    res.setHeader("X-RateLimit-Remaining", String(remaining));
    res.setHeader(
      "X-RateLimit-Reset",
      String(Math.ceil(entry.resetAt / 1000))
    );

    if (entry.count > max) {
      return res.status(429).json({
        message,
        retryAfterSeconds: Math.max(
          1,
          Math.ceil((entry.resetAt - now) / 1000)
        ),
      });
    }

    return next();
  }

  middleware.reset = () => hits.clear();
  return middleware;
}

const authLimiter = createRateLimiter({
  windowMs: 15 * 60 * 1000,
  max: 40,
  message: "Too many authentication attempts. Please try again shortly.",
  keyPrefix: "auth",
});

const apiLimiter = createRateLimiter({
  windowMs: 15 * 60 * 1000,
  max: 500,
  message: "API rate limit exceeded. Please slow down.",
  keyPrefix: "api",
});

module.exports = {
  createRateLimiter,
  authLimiter,
  apiLimiter,
};
