import { Router } from 'express';
import {
  register,
  verifyEmail,
  resendVerificationOTP,
  login,
  requestPasswordReset,
  resetPassword,
  refreshToken,
  getProfile
} from '../controllers/auth.controller';
import { authenticate, requireVerified } from '../middleware/auth.middleware';

const router = Router();

// Public routes (no authentication required)
router.post('/register', register);
router.post('/verify-email', verifyEmail);
router.post('/resend-verification', resendVerificationOTP);
router.post('/login', login);
router.post('/request-password-reset', requestPasswordReset);
router.post('/reset-password', resetPassword);
router.post('/refresh-token', refreshToken);

// Protected routes (authentication required)
router.get('/profile', authenticate, getProfile);

export default router;