import { Router } from 'express';
import { getMe, login } from '../controllers/authController.js';
import { authenticateJWT } from '../middlewares/auth.js';

const router = Router();

router.post('/login', login);
router.get('/me', authenticateJWT, getMe);

export default router;
