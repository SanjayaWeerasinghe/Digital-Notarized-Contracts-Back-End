import { Router } from 'express';
import { getAllUsers, getUserByPublicKey, getUserContacts } from '../controllers/users.controller';
import { authenticate } from '../middleware/auth.middleware';

const router = Router();

// Get all verified users (protected route - requires authentication)
router.get('/all', authenticate, getAllUsers);

// Get user by public key (protected route - requires authentication)  
router.get('/by-address/:publicKey', authenticate, getUserByPublicKey);

// Get current user's recent contacts (protected route - requires authentication)
router.get('/contacts', authenticate, getUserContacts);

export default router;