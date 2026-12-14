import { Router } from 'express';
import {
  createCategory,
  deleteCategory,
  generateUkmAccount,
  getAdminStats,
  listAdminCategories,
  listOrganizations,
  verifyOrganization,
} from '../controllers/adminController.js';
import { authenticateJWT, authorizeRoles } from '../middlewares/auth.js';

const router = Router();

router.use(authenticateJWT, authorizeRoles('admin'));

router.get('/stats', getAdminStats);

router.get('/categories', listAdminCategories);
router.post('/categories', createCategory);
router.delete('/categories/:id', deleteCategory);

router.get('/organizations', listOrganizations);
router.patch('/organizations/:id/verify', verifyOrganization);
router.post('/organizations/generate', generateUkmAccount);

export default router;
