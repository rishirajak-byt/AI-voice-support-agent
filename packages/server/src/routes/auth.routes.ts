import { Router } from 'express';
import rateLimit from 'express-rate-limit';
import { login, refresh, logout, register, listUsers, updateApiKeys } from '../controllers/auth.controller.js';
import { requireAuth, requireRole } from '../middleware/auth.middleware.js';

const router = Router();

const loginLimiter = rateLimit({
  windowMs: 15 * 60 * 1000,
  max: 10,
  message: { error: 'Too many login attempts. Please try again later.' },
  standardHeaders: true,
  legacyHeaders: false,
});

router.post('/login', loginLimiter, login);
router.post('/refresh', refresh);
router.post('/logout', logout);

// Admin-only user management
router.post('/register', requireAuth, requireRole('admin'), register);
router.get('/users', requireAuth, requireRole('admin'), listUsers);
router.put('/me/api-keys', requireAuth, updateApiKeys);

export default router;
