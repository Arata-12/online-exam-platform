import rateLimit from "express-rate-limit";

// Strict limiter for profile updates (prevents spamming PUT /profile)
export const profileUpdateLimiter = rateLimit({
  windowMs: Number(process.env.PROFILE_UPDATE_RATE_LIMIT_WINDOW_MS) || 60 * 1000,
  max: Number(process.env.PROFILE_UPDATE_RATE_LIMIT_MAX) || 5,
  keyGenerator: (req) => (req.user?.id ? `user:${req.user.id}` : req.ip),
  message: {
    success: false,
    message: "Too many profile update requests. Please wait a minute and try again.",
  },
  standardHeaders: true,
  legacyHeaders: false,
});

// General API safety limiter to prevent server overload
export const apiLimiter = rateLimit({
  windowMs: Number(process.env.API_RATE_LIMIT_WINDOW_MS) || 60 * 1000,
  max: Number(process.env.API_RATE_LIMIT_MAX) || 120,
  message: {
    success: false,
    message: "Too many requests. Please slow down and try again shortly.",
  },
  standardHeaders: true,
  legacyHeaders: false,
});
