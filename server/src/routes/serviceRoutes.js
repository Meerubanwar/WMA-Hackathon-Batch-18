import { Router } from 'express';
import { createService, listServices } from '../controllers/serviceController.js';
import { protect } from '../middleware/auth.js';
import { authorizeRoles, requireVerifiedProvider } from '../middleware/rbac.js';

const router = Router();

router.get('/', listServices);
router.post(
  '/',
  protect,
  authorizeRoles('Provider', 'Admin'),
  (req, res, next) => {
    if (req.user.role === 'Provider') {
      return requireVerifiedProvider(req, res, next);
    }
    return next();
  },
  createService
);

export default router;
