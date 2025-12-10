import { Router } from 'express';
import {
  addPublicKey,
  removePublicKey,
  getPublicKeys,
  validatePublicKey,
  findUserByPublicKey,
  validateMultiplePublicKeys
} from '../controllers/publicKey.controller';
import { authenticate, requireVerified } from '../middleware/auth.middleware';

const router = Router();

// All routes require authentication and verification
router.use(authenticate);
router.use(requireVerified);

// Public key management routes
router.get('/', getPublicKeys);                           // GET /api/public-keys
router.post('/', addPublicKey);                           // POST /api/public-keys
router.delete('/', removePublicKey);                      // DELETE /api/public-keys
router.get('/validate/:publicKey', validatePublicKey);    // GET /api/public-keys/validate/:publicKey
router.post('/validate-multiple', validateMultiplePublicKeys); // POST /api/public-keys/validate-multiple

// Public routes for finding users by public key (for contract validation)
router.get('/find-user/:publicKey', findUserByPublicKey); // GET /api/public-keys/find-user/:publicKey

export default router;