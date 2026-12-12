// In-memory brute-force limiter. Only FAILED attempts are counted, so many
// students behind one exam-room IP (NAT) can recover/check results freely,
// while guessing recovery codes or admin passwords is still throttled.
const limiters = new Set();

function createFailureLimiter({ windowMs, maxFailures }) {
  const failures = new Map();

  function keyFor(req) {
    return req.ip || req.socket?.remoteAddress || 'unknown';
  }

  function recent(key, now = Date.now()) {
    const stamps = (failures.get(key) || []).filter((stamp) => now - stamp < windowMs);
    if (stamps.length) failures.set(key, stamps);
    else failures.delete(key);
    return stamps;
  }

  const limiter = {
    isBlocked(req) {
      return recent(keyFor(req)).length >= maxFailures;
    },
    recordFailure(req) {
      const key = keyFor(req);
      const stamps = recent(key);
      stamps.push(Date.now());
      failures.set(key, stamps);
    },
    reset(req) {
      failures.delete(keyFor(req));
    },
    prune() {
      const now = Date.now();
      for (const key of [...failures.keys()]) recent(key, now);
    },
  };
  limiters.add(limiter);
  return limiter;
}

// Drop expired entries so the maps do not grow forever on a long-running server.
setInterval(() => limiters.forEach((limiter) => limiter.prune()), 5 * 60 * 1000).unref();

module.exports = { createFailureLimiter };
